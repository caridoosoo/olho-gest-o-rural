import { MercadoPagoConfig, PreApproval } from 'mercadopago';

/**
 * Retrieves the configured Mercado Pago client instance.
 * Throws a descriptive error if the access token is not configured.
 */
export function getMercadoPagoConfig(): MercadoPagoConfig {
  const accessToken = process.env.MERCADOPAGO_ACCESS_TOKEN;

  if (!accessToken) {
    throw new Error(
      'MERCADOPAGO_ACCESS_TOKEN is not defined in environment variables. Billing gateway cannot operate.'
    );
  }

  return new MercadoPagoConfig({
    accessToken,
    options: {
      timeout: 10000,
    },
  });
}

/**
 * Returns an instance of the Mercado Pago PreApproval client.
 */
export function getPreApprovalClient(): PreApproval {
  const client = getMercadoPagoConfig();
  return new PreApproval(client);
}

export interface CreateSubscriptionPreapprovalParams {
  payerEmail: string;
  organizationId: string;
  backUrl: string;
  planName?: string;
  amount?: number;
}

export interface PreapprovalResult {
  id: string;
  initPoint: string;
  status: string;
  externalReference: string;
}

/**
 * Creates a recurring subscription preapproval (assinatura recorrente) in Mercado Pago.
 * Price: R$ 97.00 / month in BRL.
 */
export async function createSubscriptionPreapproval({
  payerEmail,
  organizationId,
  backUrl,
  planName = 'OLHO Gestão Rural — Plano Premium Mensal',
  amount = 97.0,
}: CreateSubscriptionPreapprovalParams): Promise<PreapprovalResult> {
  const preApproval = getPreApprovalClient();

  const externalReference = `org_${organizationId}`;

  const response = await preApproval.create({
    body: {
      payer_email: payerEmail,
      back_url: backUrl,
      reason: planName,
      auto_recurring: {
        frequency: 1,
        frequency_type: 'months',
        transaction_amount: amount,
        currency_id: 'BRL',
      },
      external_reference: externalReference,
      status: 'pending',
    },
  });

  if (!response.init_point || !response.id) {
    throw new Error('Mercado Pago preapproval response did not return an init_point or id.');
  }

  return {
    id: response.id,
    initPoint: response.init_point,
    status: response.status || 'pending',
    externalReference,
  };
}

/**
 * Fetches preapproval details from Mercado Pago by PreApproval ID.
 */
export async function getSubscriptionPreapproval(preapprovalId: string) {
  const preApproval = getPreApprovalClient();
  return await preApproval.get({ id: preapprovalId });
}
