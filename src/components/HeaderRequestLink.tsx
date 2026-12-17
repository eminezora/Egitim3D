'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

export function HeaderRequestLink({ className }: { className?: string }) {
  const pathname = usePathname();
  if (pathname === '/panel' || pathname.startsWith('/panel/')) return null;
  return (
    <Link href="/panel/talep" className={className}>
      Materyal Talep Et
    </Link>
  );
}
