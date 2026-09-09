import Link from 'next/link';
import { Bell, CreditCard, HelpCircle, Settings, ShieldCheck, Users } from 'lucide-react';
import { getActiveFarm } from '@/lib/product/server';
import { getFarmOverviewAction } from '@/app/actions/overview.actions';
import { SectionHeader } from '@/components/product/section-header';
import { AutomationBanner } from '@/components/product/automation-banner';
import { SignOutButton } from '@/components/product/sign-out-button';

export const metadata = { title: 'Mais | OLHO' };

const GROUPS: { title: string; links: { label: string; detail: string; href: string; Icon: typeof Settings }[] }[] = [
  {
    title: 'Conta e acesso',
    links: [
      { label: 'Perfil e segurança', detail: 'Dados pessoais e senha', href: '/dashboard/perfil', Icon: ShieldCheck },
      { label: 'Pessoas e permissões', detail: 'Quem acessa esta fazenda', href: '/dashboard/perfil', Icon: Users },
      { label: 'Notificações', detail: 'Avisos importantes', href: '/dashboard/timeline', Icon: Bell },
    ],
  },
  {
    title: 'Gestão completa',
    links: [
      { label: 'Relatórios', detail: 'Visão detalhada e exportação', href: '/dashboard/relatorios', Icon: Settings },
      { label: 'Clima e pulverização', detail: 'Previsão e janelas', href: '/dashboard/clima', Icon: Settings },
      { label: 'Linha do tempo', detail: 'Histórico da operação', href: '/dashboard/timeline', Icon: Settings },
    ],
  },
  {
    title: 'Assinatura e ajuda',
    links: [
      { label: 'Assinatura', detail: 'Plano e faturamento', href: '/dashboard/assinatura', Icon: CreditCard },
      { label: 'Ajuda', detail: 'Como usar o OLHO', href: '/dashboard/timeline', Icon: HelpCircle },
    ],
  },
];

export default async function MaisPage() {
  const { farm } = await getActiveFarm();
  const overview = farm ? await getFarmOverviewAction(farm.id).catch(() => null) : null;
  const data = overview && overview.success ? overview.data : null;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-[family-name:var(--font-fraunces)] text-3xl font-semibold tracking-tight">Mais</h1>
        <p className="mt-1 text-sm text-[var(--olho-ink-600)]">Ajustes, conta e o restante do OLHO.</p>
      </div>

      <AutomationBanner
        connected={data?.automationConnected ?? false}
        lastReceivedAt={data?.automationLastReceivedAt ?? null}
      />

      {GROUPS.map((group) => (
        <section key={group.title} aria-label={group.title}>
          <SectionHeader title={group.title} />
          <ul className="divide-y divide-[var(--olho-line)] rounded-2xl border border-[var(--olho-line)] bg-[var(--olho-paper-50)]">
            {group.links.map(({ label, detail, href, Icon }) => (
              <li key={label}>
                <Link href={href} className="flex min-h-[60px] items-center gap-3 px-4 py-3 hover:bg-[var(--olho-paper-200)]/60">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--olho-paper-200)] text-[var(--olho-ink-600)]">
                    <Icon className="h-4 w-4" aria-hidden />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold text-[var(--olho-ink-900)]">{label}</span>
                    <span className="block truncate text-xs text-[var(--olho-ink-600)]">{detail}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}

      <SignOutButton />
    </div>
  );
}
