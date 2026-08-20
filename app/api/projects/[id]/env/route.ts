import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import {
  getProjectEnvVarsSafe,
  setProjectEnvVar,
  deleteProjectEnvVar,
} from "@/lib/db/env-vars";
import { getProjectById } from "@/lib/db/project";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { user, response } = await requireAuth(request);
  if (response) return response;

  const { id } = await params;
  const project = await getProjectById(id, user.id);
  if (!project) {
    return NextResponse.json({ error: "Project not found" }, { status: 404 });
  }

  const vars = await getProjectEnvVarsSafe(id);
  return NextResponse.json(vars);
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { user, response } = await requireAuth(request);
  if (response) return response;

  const { id } = await params;
  const project = await getProjectById(id, user.id);
  if (!project) {
    return NextResponse.json({ error: "Project not found" }, { status: 404 });
  }

  const body = await request.json();
  const { key, value, description, isSecret } = body;

  if (!key || typeof key !== "string") {
    return NextResponse.json({ error: "Key is required" }, { status: 400 });
  }
  if (!value || typeof value !== "string") {
    return NextResponse.json({ error: "Value is required" }, { status: 400 });
  }

  // Validate env var key format
  if (!/^[A-Z_][A-Z0-9_]*$/i.test(key)) {
    return NextResponse.json(
      { error: "Key must be alphanumeric with underscores, starting with a letter" },
      { status: 400 },
    );
  }

  const envVar = await setProjectEnvVar({
    projectId: id,
    key,
    value,
    description,
    isSecret,
  });

  return NextResponse.json(envVar, { status: 201 });
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { user, response } = await requireAuth(request);
  if (response) return response;

  const { id } = await params;
  const project = await getProjectById(id, user.id);
  if (!project) {
    return NextResponse.json({ error: "Project not found" }, { status: 404 });
  }

  const { searchParams } = new URL(request.url);
  const key = searchParams.get("key");
  if (!key) {
    return NextResponse.json({ error: "Key is required" }, { status: 400 });
  }

  await deleteProjectEnvVar(id, key);
  return NextResponse.json({ ok: true });
}
