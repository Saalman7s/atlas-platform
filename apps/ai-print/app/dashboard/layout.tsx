import { ReactNode } from 'react';
import { getServerSession } from 'next-auth';
import { redirect } from 'next/navigation';
import { AppShell } from '@/components/layouts/app-shell';
import { authOptions } from '@/lib/auth';

export default async function DashboardLayout({
  children,
}: {
  children: ReactNode;
}) {
  const session = await getServerSession(authOptions);
  if (!session) {
    redirect('/login');
  }

  return <AppShell userName={session.user?.name}>{children}</AppShell>;
}
