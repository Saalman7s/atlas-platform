// The single account-creation path for the panel (consolidation card 07).
//
// Both POST /api/auth/signup (canonical) and POST /api/auth/register
// (deprecated alias) call createAccount(), so a new user ALWAYS gets a BASIC
// subscription. Before this, /signup created a User with no Subscription and
// that user's first POST /api/sites was refused with 403.
import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import { Prisma } from '@prisma/aatilis-client';
import prisma from '@/lib/prisma';
import { getPricingPlan } from '@/lib/pricing';
import { sendEmail } from '@/services/send-email';

export type CreateAccountStatus = 'created' | 'exists-verified' | 'exists-unverified';

export interface CreateAccountInput {
  name: string;
  email: string;
  phone?: string | null;
  password: string;
}

export interface CreateAccountOptions {
  /**
   * 'send' (default): mail a verification link for a new or unverified account.
   * 'skip': never mail. /api/auth/register passes this because it never sent
   * mail, and a deprecated alias must not grow new side effects.
   */
  verification?: 'send' | 'skip';
}

export interface CreateAccountResult {
  status: CreateAccountStatus;
  userId: string;
  /** True only when a verification mail was handed to the mailer successfully. */
  mailSent: boolean;
}

const BASIC_TRIAL_DAYS = 30;
const MAIL_TIMEOUT_MS = 10_000;

/** Subscription fields for the BASIC plan. Limits come from pricing_plans; the
 *  fallback values are the same ones /api/auth/register always used. */
async function basicSubscriptionData(userId: string): Promise<Prisma.SubscriptionUncheckedCreateInput> {
  const basicPlan = await getPricingPlan('BASIC');
  return {
    userId,
    plan: 'BASIC',
    diskQuota: basicPlan?.diskQuotaMb ?? 2048, // 2 GB
    bandwidth: basicPlan?.bandwidthMb ?? 10240, // 10 GB / month
    sitesLimit: basicPlan?.sitesLimit ?? 1,
    isActive: true,
    expiresAt: new Date(Date.now() + BASIC_TRIAL_DAYS * 24 * 60 * 60 * 1000),
  };
}

/** Create the BASIC subscription only if the user has none. `userId` is
 *  @unique, so skipDuplicates (INSERT .. ON CONFLICT DO NOTHING) makes this
 *  race-free: concurrent callers can never produce a second row. */
async function ensureSubscription(userId: string): Promise<void> {
  await prisma.subscription.createMany({
    data: [await basicSubscriptionData(userId)],
    skipDuplicates: true,
  });
}

async function sendVerificationEmail(userId: string, email: string, name: string): Promise<void> {
  const token = crypto.randomBytes(32).toString('hex');

  await prisma.verificationToken.create({
    data: {
      identifier: userId,
      token,
      expires: new Date(Date.now() + 1 * 60 * 60 * 1000), // 1 hour
    },
  });

  const verificationUrl = `${process.env.NEXTAUTH_URL}/verify-email?token=${token}`;

  let timer: NodeJS.Timeout | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error('verification mail timed out')), MAIL_TIMEOUT_MS);
  });
  try {
    await Promise.race([
      sendEmail({
        to: email,
        subject: 'Account Activation',
        content: {
          title: `Hello, ${name}`,
          subtitle: 'Click the link below to verify your email address and activate your account.',
          buttonLabel: 'Activate account',
          buttonUrl: verificationUrl,
          description: 'This link is valid for 1 hour. If you did not request this email, you can safely ignore it.',
        },
      }),
      timeout,
    ]);
  } finally {
    clearTimeout(timer);
  }
}

/** Mail failure is logged, never thrown: the account already exists and the
 *  user can ask for another link by submitting /signup again. */
async function trySendVerification(userId: string, email: string, name: string): Promise<boolean> {
  try {
    await sendVerificationEmail(userId, email, name);
    return true;
  } catch (err) {
    console.error('[createAccount] verification mail failed for user', userId, err);
    return false;
  }
}

async function handleExisting(
  user: { id: string; email: string; name: string; emailVerified: boolean },
  verification: 'send' | 'skip',
): Promise<CreateAccountResult> {
  if (user.emailVerified) {
    return { status: 'exists-verified', userId: user.id, mailSent: false };
  }

  // Old /signup users have no subscription: heal them on their next attempt.
  await ensureSubscription(user.id);

  let mailSent = false;
  if (verification === 'send') {
    await prisma.verificationToken.deleteMany({ where: { identifier: user.id } });
    mailSent = await trySendVerification(user.id, user.email, user.name);
  }
  return { status: 'exists-unverified', userId: user.id, mailSent };
}

export async function createAccount(
  input: CreateAccountInput,
  options: CreateAccountOptions = {},
): Promise<CreateAccountResult> {
  const verification = options.verification ?? 'send';
  const { name, email, phone, password } = input;

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) return handleExisting(existing, verification);

  const hashedPassword = await bcrypt.hash(password, 10);
  // Read outside the transaction: pricing_plans is cached and read-only here.
  const subscriptionTemplate = await basicSubscriptionData('');

  let user: { id: string; email: string; name: string };
  try {
    // User + Subscription commit together or not at all.
    user = await prisma.$transaction(async (tx) => {
      const created = await tx.user.create({
        data: {
          email,
          password: hashedPassword,
          name,
          phone: phone || null,
          role: 'USER',
          emailVerified: false,
          isActive: true,
        },
      });
      await tx.subscription.create({
        data: { ...subscriptionTemplate, userId: created.id },
      });
      return created;
    });
  } catch (err) {
    // Two simultaneous signups with one email: the loser hits users.email's
    // unique index. Resolve it as "already exists" instead of a 500.
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
      const raced = await prisma.user.findUnique({ where: { email } });
      if (raced) return handleExisting(raced, verification);
    }
    throw err;
  }

  // After commit, so a mail problem can never roll back or fail the signup.
  const mailSent = verification === 'send' ? await trySendVerification(user.id, user.email, user.name) : false;
  return { status: 'created', userId: user.id, mailSent };
}
