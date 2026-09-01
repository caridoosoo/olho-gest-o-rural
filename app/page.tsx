import React from 'react';
import type { Metadata } from 'next';
import {
  Navbar,
  Hero,
  TrustBar,
  FeaturePillars,
  InteractiveDemo,
  PricingTable,
  Testimonials,
  CtaBanner,
  Footer,
} from '@/components/marketing';

export const metadata: Metadata = {
  title: 'OLHO Gestão Rural — Veja sua fazenda com outros olhos',
  description:
    'Plataforma inteligente de gestão agropecuária: NF-e automática, controle de rebanho, agrometeorologia com Delta T e Copilot Agro com IA.',
};

export default function HomePage() {
  return (
    <div className="min-h-screen flex flex-col bg-[var(--surface-canvas)] text-[var(--color-cinza-900)] selection:bg-[var(--color-verde-200)] selection:text-[var(--color-verde-950)] dark:bg-[var(--surface-canvas)] dark:text-[var(--color-creme-50)]">
      {/* Sticky Navigation Bar */}
      <Navbar />

      {/* Main Content Area */}
      <main className="flex-1">
        {/* Direction A Editorial Agritech Hero */}
        <Hero />

        {/* Institutional Trust Bar & Technology Seals */}
        <TrustBar />

        {/* 4 Core Agricultural Feature Pillars */}
        <FeaturePillars />

        {/* 4-Tab Interactive Product Demonstration */}
        <InteractiveDemo />

        {/* Transparent Free vs Premium Pricing Table & FAQ */}
        <PricingTable />

        {/* Brazilian Rural Proof Case Studies */}
        <Testimonials />

        {/* Pre-footer Callout Banner */}
        <CtaBanner />
      </main>

      {/* Accessible Semantic Footer */}
      <Footer />
    </div>
  );
}
