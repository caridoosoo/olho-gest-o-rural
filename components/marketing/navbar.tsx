'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { Menu, X, ArrowRight, ShieldCheck, Sprout } from 'lucide-react';
import { Button } from '@/components/ui/button';

export const Navbar: React.FC = () => {
  const [isScrolled, setIsScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const navLinks = [
    { label: 'Recursos', href: '#recursos' },
    { label: 'Inteligência', href: '#inteligencia' },
    { label: 'Demonstração', href: '#demonstracao' },
    { label: 'Planos', href: '#planos' },
    { label: 'Sobre', href: '#sobre' },
  ];

  return (
    <header
      className={`sticky top-0 z-40 w-full transition-all duration-300 ${
        isScrolled
          ? 'bg-[var(--color-creme-50)]/90 backdrop-blur-md shadow-xs border-b border-[var(--color-creme-400)]/60 dark:bg-[var(--color-verde-950)]/90 dark:border-[var(--color-verde-850)]'
          : 'bg-transparent border-b border-transparent'
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
        {/* Brand Logo */}
        <Link href="/" className="flex items-center gap-3 group focus:outline-none">
          <div className="w-10 h-10 rounded-xl bg-[var(--color-verde-700)] text-[var(--color-creme-50)] flex items-center justify-center shadow-sm group-hover:bg-[var(--color-verde-800)] transition-colors">
            <Sprout className="w-6 h-6" />
          </div>
          <div className="flex flex-col">
            <div className="flex items-center gap-1">
              <span className="text-xl font-bold tracking-tight text-[var(--color-cinza-900)] dark:text-[var(--color-creme-50)]">
                OLHO<span className="text-[var(--color-terra-400)]">.</span>
              </span>
            </div>
            <span className="text-[10px] font-semibold tracking-wider text-[var(--color-cinza-500)] dark:text-[var(--color-creme-400)] -mt-1 uppercase">
              Gestão rural
            </span>
          </div>
        </Link>

        {/* Desktop Navigation Links */}
        <nav className="hidden md:flex items-center gap-8" aria-label="Navegação principal">
          {navLinks.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="text-sm font-medium text-[var(--color-cinza-700)] hover:text-[var(--color-verde-700)] dark:text-[var(--color-creme-200)] dark:hover:text-[var(--color-verde-300)] transition-colors"
            >
              {link.label}
            </a>
          ))}
        </nav>

        {/* Auth & CTA Actions */}
        <div className="hidden md:flex items-center gap-4">
          <Link
            href="/login"
            className="text-sm font-medium text-[var(--color-cinza-700)] hover:text-[var(--color-cinza-900)] dark:text-[var(--color-creme-200)] dark:hover:text-[var(--color-creme-50)] px-3 py-2 transition-colors"
          >
            Entrar
          </Link>

          <Link href="/cadastro?plan=premium">
            <Button
              variant="primary"
              size="md"
              rightIcon={<ArrowRight className="w-4 h-4" />}
              className="shadow-sm"
            >
              Experimentar grátis
            </Button>
          </Link>
        </div>

        {/* Mobile menu button */}
        <div className="flex md:hidden">
          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="p-2 rounded-lg text-[var(--color-cinza-700)] hover:bg-[var(--color-creme-200)] dark:text-[var(--color-creme-200)] dark:hover:bg-[var(--color-verde-900)] focus:outline-none"
            aria-expanded={mobileMenuOpen}
            aria-label="Abrir menu de navegação"
          >
            {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>
      </div>

      {/* Mobile menu sheet */}
      {mobileMenuOpen && (
        <div className="md:hidden border-b border-[var(--color-creme-400)]/80 bg-[var(--surface-card)] px-4 pt-2 pb-6 space-y-4 shadow-lg animate-slide-down dark:bg-[var(--surface-card)] dark:border-[var(--color-verde-850)]">
          <nav className="flex flex-col space-y-3 pt-2">
            {navLinks.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={() => setMobileMenuOpen(false)}
                className="text-base font-medium text-[var(--color-cinza-800)] hover:text-[var(--color-verde-700)] px-2 py-1.5 rounded-md hover:bg-[var(--color-creme-200)] dark:text-[var(--color-creme-100)] dark:hover:bg-[var(--color-verde-900)]"
              >
                {link.label}
              </a>
            ))}
          </nav>

          <div className="pt-4 border-t border-[var(--color-creme-300)]/60 dark:border-[var(--color-verde-850)] flex flex-col gap-3">
            <Link
              href="/login"
              onClick={() => setMobileMenuOpen(false)}
              className="w-full text-center py-2.5 text-sm font-semibold text-[var(--color-cinza-800)] hover:bg-[var(--color-creme-200)] rounded-lg dark:text-[var(--color-creme-100)]"
            >
              Entrar na conta
            </Link>

            <Link
              href="/cadastro?plan=premium"
              onClick={() => setMobileMenuOpen(false)}
              className="w-full"
            >
              <Button variant="primary" size="lg" className="w-full justify-center">
                Experimentar 14 dias grátis
              </Button>
            </Link>
          </div>
        </div>
      )}
    </header>
  );
};
