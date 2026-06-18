// Source: vendor/metronic/metronic-tailwind-react-demos/app/components/layouts/demo8/components/toolbar.tsx
'use client';

import { ReactNode } from 'react';
import { Container } from '@/components/common/container';

export interface ToolbarHeadingProps {
  title?: string | ReactNode;
}

function Toolbar({ children }: { children?: ReactNode }) {
  return (
    <div className="pb-5">
      <Container className="flex items-center justify-between flex-wrap gap-3">
        {children}
      </Container>
    </div>
  );
}

function ToolbarActions({ children }: { children?: ReactNode }) {
  return <div className="flex items-center flex-wrap gap-2.5">{children}</div>;
}

function ToolbarHeading({ title = 'داشبورد' }: ToolbarHeadingProps) {
  return (
    <div className="flex items-center flex-wrap gap-1 lg:gap-5">
      <h1 className="font-medium text-base text-mono">
        {title}
      </h1>
    </div>
  );
}

export { Toolbar, ToolbarActions, ToolbarHeading };
