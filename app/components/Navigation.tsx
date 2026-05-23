'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

export function Navigation() {
  const pathname = usePathname();

  const links = [
    { href: '/dashboard', label: 'Dashboard', icon: '📊' },
    { href: '/agents', label: 'Agents', icon: '⚙️' },
    { href: '/session', label: 'Live Session', icon: '💬' },
  ];

  return (
    <nav className="bg-slate-900 border-b border-slate-700 h-16 flex items-center px-6">
      <div className="flex items-center gap-8 w-full">
        <Link href="/" className="text-white font-bold text-lg hover:text-blue-400">
          Voice Agent Lab
        </Link>
        <div className="flex gap-6">
          {links.map((link) => {
            const isActive = pathname === link.href || pathname.startsWith(link.href);
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`flex items-center gap-2 px-3 py-2 rounded transition-colors ${
                  isActive
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                }`}
              >
                <span>{link.icon}</span>
                {link.label}
              </Link>
            );
          })}
        </div>
      </div>
    </nav>
  );
}
