import type {
  FiscalGatewayAdapter,
  FiscalProviderName,
} from '../ports/fiscal-gateway.port.js';
import { FocusNfeProvider } from './focus-nfe.adapter.js';
import { MockFiscalProvider } from './mock-fiscal.adapter.js';
import { NuvemFiscalProvider } from './nuvem-fiscal.adapter.js';

export interface ResolvedFiscalGateway {
  adapter: FiscalGatewayAdapter;
  provedorPrimarioPreferido: FiscalProviderName;
  fallbackAtivo: boolean;
}

function isRealSecret(val: string | undefined): boolean {
  if (!val || val.trim().length < 4) return false;
  return !/sua-|seu-|placeholder|change-me/i.test(val.trim());
}

/**
 * Resolve o Gateway Fiscal SEFAZ oficial da Etapa 7:
 * - Primário oficial: `NuvemFiscalProvider` (`nuvem_fiscal`) quando `NUVEM_FISCAL_CLIENT_ID` e `NUVEM_FISCAL_CLIENT_SECRET` estão presentes;
 * - Secundário: `FocusNfeProvider` (`focus_nfe`) quando solicitado via `FISCAL_GATEWAY_PROVIDER=focus_nfe` com `FOCUS_NFE_TOKEN`;
 * - Fallback automático local: `MockFiscalProvider` (`mock`) quando as chaves de nuvem ainda não foram preenchidas no `.env`.
 */
export function resolveFiscalGatewayAdapter(
  env: Record<string, string | undefined> = process.env,
): ResolvedFiscalGateway {
  const explicit = (env.FISCAL_GATEWAY_PROVIDER ?? env.FISCAL_PROVIDER ?? '').trim().toLowerCase();
  const nuvemId = env.NUVEM_FISCAL_CLIENT_ID?.trim();
  const nuvemSecret = env.NUVEM_FISCAL_CLIENT_SECRET?.trim();
  const focusToken = env.FOCUS_NFE_TOKEN?.trim();

  if (explicit === 'mock') {
    return {
      adapter: new MockFiscalProvider(),
      provedorPrimarioPreferido: 'nuvem_fiscal',
      fallbackAtivo: false,
    };
  }

  if (explicit === 'focus_nfe' && isRealSecret(focusToken)) {
    const ambiente = env.FISCAL_ENVIRONMENT === 'producao' ? 'producao' : 'homologacao';
    return {
      adapter: new FocusNfeProvider({ apiToken: focusToken!, ambiente }),
      provedorPrimarioPreferido: 'focus_nfe',
      fallbackAtivo: false,
    };
  }

  if (isRealSecret(nuvemId) && isRealSecret(nuvemSecret)) {
    return {
      adapter: new NuvemFiscalProvider({
        clientId: nuvemId!,
        clientSecret: nuvemSecret!,
        baseUrl: env.NUVEM_FISCAL_BASE_URL,
      }),
      provedorPrimarioPreferido: 'nuvem_fiscal',
      fallbackAtivo: false,
    };
  }

  return {
    adapter: new MockFiscalProvider(),
    provedorPrimarioPreferido: 'nuvem_fiscal',
    fallbackAtivo: true,
  };
}
