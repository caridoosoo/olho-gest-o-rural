import { Wifi, WifiOff } from 'lucide-react';

function timeAgoPt(iso: string | null): string | null {
  if (!iso) return null;
  const minutes = Math.floor((Date.now() - Date.parse(iso)) / 60_000);
  if (!Number.isFinite(minutes) || minutes < 0) return null;
  if (minutes < 1) return 'agora mesmo';
  if (minutes < 60) return `há ${minutes} ${minutes === 1 ? 'minuto' : 'minutos'}`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `há ${hours} ${hours === 1 ? 'hora' : 'horas'}`;
  const days = Math.floor(hours / 24);
  return `há ${days} ${days === 1 ? 'dia' : 'dias'}`;
}

export function AutomationBanner({ connected, lastReceivedAt }: { connected: boolean; lastReceivedAt: string | null }) {
  const ago = timeAgoPt(lastReceivedAt);
  return (
    <section aria-label="Entrada automática de documentos" className="flex items-center gap-3 rounded-2xl bg-[var(--olho-pine-900)] p-4 text-white">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/10">
        {connected ? <Wifi className="h-5 w-5" aria-hidden /> : <WifiOff className="h-5 w-5" aria-hidden />}
      </span>
      <div className="min-w-0">
        <p className="text-sm font-semibold">Entrada automática de documentos</p>
        <p className="truncate text-xs text-white/70">
          {connected
            ? ago
              ? `Conectado · último documento ${ago}`
              : 'Conectado · aguardando o primeiro documento'
            : 'Não configurado — envie pelo Movimentações por enquanto'}
        </p>
      </div>
    </section>
  );
}
