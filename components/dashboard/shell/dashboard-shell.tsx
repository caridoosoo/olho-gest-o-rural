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
    <div className="flex min-h-screen bg-surface-canvas transition-colors duration-200">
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

        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          {children}
        </main>
      </div>
    </div>
  );
}
