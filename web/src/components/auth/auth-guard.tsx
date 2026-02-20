'use client';

import { useEffect } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { isAuthenticated } from '@/lib/auth';

const PUBLIC_PATHS = ['/', '/auth/login', '/auth/register', '/auth/forgot-password', '/auth/reset-password', '/auth/confirm-email', '/share'];

export function AuthGuard({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const isPublic = PUBLIC_PATHS.some((p) => pathname === p || pathname?.startsWith('/share/'));
    if (!isPublic && !isAuthenticated()) {
      router.replace('/auth/login');
    }
  }, [pathname, router]);

  return <>{children}</>;
}
