'use client';

import React, { useState } from 'react';
import { Sidebar } from './sidebar';
import { Topbar } from './topbar';
import type { Farm, UserRole } from '@/types/tenant.types';

interface DashboardShellProps {
  farms: Farm[];
  currentFarm: Farm | null;
  currentRole: UserRole | null;
  children: React.ReactNode;
}

export function DashboardShell({
  farms,
  currentFarm,
  currentRole,
  children,
}: DashboardShellProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <div className="flex min-h-screen bg-[var(--surface-canvas)]">
      <Sidebar
        farms={farms}
        currentFarm={currentFarm}
        isOpenMobile={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex flex-1 flex-col min-w-0">
        <Topbar
          currentFarm={currentFarm}
          currentRole={currentRole}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
        />

        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {children}
        </main>
      </div>
    </div>
  );
}
