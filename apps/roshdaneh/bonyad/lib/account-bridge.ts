import { db as foundationDb } from '@/bonyad/lib/db'
import { db as socialDb } from '@/lib/db'

/**
 * رشدانه هنوز دو client داده دارد. شناسهٔ یک فرد باید در هر دو یکی بماند تا
 * ورود، پروفایل اجتماعی و عضویت‌های سازمانی به حساب‌های جداگانه ختم نشوند.
 */
export async function ensureMirroredAccount(phone: string) {
  const [foundationUser, socialUser] = await Promise.all([
    foundationDb.user.findUnique({ where: { phone }, select: { id: true, phone: true, name: true, password: true, isActive: true } }),
    socialDb.user.findUnique({ where: { phone }, select: { id: true, phone: true, username: true, email: true, password: true, displayName: true, isActive: true } }),
  ])

  if (foundationUser && socialUser && foundationUser.id !== socialUser.id) {
    throw new Error('ACCOUNT_LINK_CONFLICT')
  }

  const id = foundationUser?.id ?? socialUser?.id
  if (!id) return null

  if (!foundationUser && socialUser) {
    await foundationDb.user.create({
      data: {
        id: socialUser.id,
        phone,
        name: socialUser.displayName || socialUser.username,
        password: socialUser.password,
        role: 'OPERATOR',
        isActive: socialUser.isActive,
      },
    })
  }

  if (!socialUser && foundationUser) {
    const suffix = foundationUser.id.replace(/[^a-zA-Z0-9]/g, '').slice(-8) || 'account'
    await socialDb.user.create({
      data: {
        id: foundationUser.id,
        phone,
        username: `r${phone}_${suffix}`,
        email: `member-${suffix}-${phone}@roshdaneh.invalid`,
        password: foundationUser.password,
        displayName: foundationUser.name,
        role: 'personal',
        requestedRole: 'personal',
        approvalStatus: 'pending',
        accountStatus: foundationUser.isActive ? 'active' : 'blocked',
        isActive: foundationUser.isActive,
      },
    })
  }

  return { id }
}
