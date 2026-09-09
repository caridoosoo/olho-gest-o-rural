import { NextResponse } from 'next/server';

/** Liveness: processo vivo. Sem dependências, sem segredos. */
export async function GET() {
  return NextResponse.json(
    { status: 'ok', service: 'olho-fazenda', ts: new Date().toISOString() },
    { status: 200 }
  );
}
