'use server';

import { redirect } from 'next/navigation';
import { getServerSession } from 'next-auth/next';
import authOptions from '@/app/api/auth/[...nextauth]/auth-options';

export default async function Home() {
  const session = await getServerSession(authOptions);

  if (!session) {
    redirect('/signin');
  }

  // Redirect authenticated users to dashboard
  redirect('/dashboard/sites');
}
