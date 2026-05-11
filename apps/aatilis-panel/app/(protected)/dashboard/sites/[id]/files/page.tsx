import { redirect } from 'next/navigation';

export default async function SiteFilesPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  redirect(`/dashboard/file-manager?siteId=${encodeURIComponent(id)}`);
}
