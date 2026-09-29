import { redirect } from 'next/navigation';

interface PageProps {
  params: Promise<{ workspaceId: string }>;
}

export default async function AdminWorkspaceDetailPage({ params }: PageProps) {
  const { workspaceId } = await params;
  redirect(`/admin/workspaces/${workspaceId}/overview`);
}
