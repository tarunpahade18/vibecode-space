import { NextRequest, NextResponse } from "next/server";

import { requireAuth } from "@/lib/auth";
import { getOrCreateApiKey } from "@/lib/mcp/api-key";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function getOrCreateKey(request: NextRequest) {
  const { user, response } = await requireAuth(request);
  if (response) return response;

  const apiKey = await getOrCreateApiKey(user.id);
  return NextResponse.json({ apiKey });
}

export async function GET(request: NextRequest) {
  return getOrCreateKey(request);
}

export async function POST(request: NextRequest) {
  return getOrCreateKey(request);
}
