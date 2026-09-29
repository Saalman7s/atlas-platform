'use client';

export const dynamic = 'force-dynamic';

import { Container } from '@/components/common/container';
import { MainLightSidebarContent } from '../components/dashboard-content';

export default function DashboardPage() {
  return (
    <Container>
      <MainLightSidebarContent />
    </Container>
  );
}
