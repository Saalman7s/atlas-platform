'use client';

import Link, { LinkProps } from 'next/link';
import { useNavigationLoading } from '@/hooks/use-navigation-loading';
import { ReactNode, MouseEvent } from 'react';

interface NavigationLinkProps extends LinkProps {
  children: ReactNode;
  className?: string;
  onClick?: (e: MouseEvent<HTMLAnchorElement>) => void;
}

export function NavigationLink({ 
  children, 
  onClick, 
  ...props 
}: NavigationLinkProps) {
  const { startLoading } = useNavigationLoading();

  const handleClick = (e: MouseEvent<HTMLAnchorElement>) => {
    // فراخوانی onClick اصلی اگر وجود داشته باشد
    if (onClick) {
      onClick(e);
    }
    
    // اگر لینک prevent default نشده باشد، لودینگ را شروع کن
    if (!e.defaultPrevented) {
      startLoading();
    }
  };

  return (
    <Link {...props} onClick={handleClick}>
      {children}
    </Link>
  );
}
