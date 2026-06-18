import { ReactNode } from 'react';
import { getServerSession } from 'next-auth';
import { redirect } from 'next/navigation';
import { Demo8Layout } from '@/components/layout/demo8-layout';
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

  return <Demo8Layout>{children}</Demo8Layout>;
}
