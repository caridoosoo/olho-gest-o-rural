import type { NextRequest } from 'next/server';
import { forwardNextRequestToFastify } from '../../../lib/server-api-bridge';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  return forwardNextRequestToFastify(req);
}

export async function POST(req: NextRequest) {
  return forwardNextRequestToFastify(req);
}

export async function PATCH(req: NextRequest) {
  return forwardNextRequestToFastify(req);
}

export async function PUT(req: NextRequest) {
  return forwardNextRequestToFastify(req);
}

export async function DELETE(req: NextRequest) {
  return forwardNextRequestToFastify(req);
}
