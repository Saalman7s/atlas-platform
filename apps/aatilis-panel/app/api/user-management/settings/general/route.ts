import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { getClientIP } from '@/lib/api';
import { prisma } from '@/lib/prisma';
import { deleteFromS3, uploadToS3 } from '@/lib/s3-upload';
import { systemLog } from '@/services/system-log';
import { GeneralSettingsSchema } from '@/app/(protected)/user-management/settings/forms/general-settings-schema';
import authOptions from '@/app/api/auth/[...nextauth]/auth-options';

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);

    if (!session) {
      return NextResponse.json(
        { message: 'Unauthorized request' },
        { status: 401 },
      );
    }

    const clientIp = getClientIP(request);
    const formData = await request.formData();

    const parsedData = {
      name: formData.get('name'),
      logoFile: formData.get('logoFile'),
      logoAction: formData.get('logoAction'),
      active: formData.get('active') === 'true',
      address: formData.get('address'),
      websiteURL: formData.get('websiteURL'),
      supportEmail: formData.get('supportEmail'),
      supportPhone: formData.get('supportPhone'),
      language: formData.get('language'),
      timezone: formData.get('timezone'),
      currency: formData.get('currency'),
      currencyFormat: formData.get('currencyFormat'),
    };

    const validationResult = GeneralSettingsSchema.safeParse(parsedData);
    if (!validationResult.success) {
      return NextResponse.json(
        { message: 'Invalid input. Please check your data and try again.' },
        { status: 400 },
      );
    }

    const { logoFile, logoAction, ...fields } = validationResult.data;

    // Handle logo
    const currentLogo = await prisma.setting.findUnique({ where: { key: 'logo' } });

    if (logoAction === 'remove' && currentLogo?.value) {
      try {
        await deleteFromS3(currentLogo.value);
      } catch (error) {
        console.error('Failed to remove logo from MinIO:', error);
      }
    }

    let logoUrl: string | undefined;
    if (logoAction === 'save' && logoFile instanceof File && logoFile.size > 0) {
      try {
        logoUrl = await uploadToS3(logoFile, 'misc');
      } catch {
        return NextResponse.json(
          { message: 'Failed to upload logo.' },
          { status: 500 },
        );
      }
    }

    // Upsert all setting fields
    const updates: Record<string, string> = {};
    for (const [key, value] of Object.entries(fields)) {
      if (value !== undefined && value !== null) {
        updates[key] = String(value);
      }
    }

    if (logoAction === 'remove') {
      updates.logo = '';
    } else if (logoAction === 'save' && logoUrl) {
      updates.logo = logoUrl;
    }

    await Promise.all(
      Object.entries(updates).map(([key, value]) =>
        prisma.setting.upsert({
          where: { key },
          update: { value },
          create: { key, value },
        }),
      ),
    );

    await systemLog({
      event: 'update',
      userId: session.user.id,
      entityType: 'system.settings',
      description: 'General settings updated.',
      ipAddress: clientIp,
    });

    return NextResponse.json(
      { message: 'Settings updated successfully' },
      { status: 200 },
    );
  } catch (error) {
    return NextResponse.json(
      { message: 'Oops! Something went wrong. ' + error },
      { status: 500 },
    );
  }
}
