import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { getPrisma } from "@/lib/prisma";

export async function GET(request: NextRequest) {
  const { user, response } = await requireAuth(request);
  if (response) return response;

  const prisma = getPrisma();
  const projects = await prisma.project.findMany({
    where: { userId: user.id },
    orderBy: { updatedAt: "desc" },
    include: {
      _count: { select: { envVars: true, chats: true } },
    },
  });

  return NextResponse.json(projects);
}

export async function POST(request: NextRequest) {
  const { user, response } = await requireAuth(request);
  if (response) return response;

  const body = await request.json().catch(() => null);
  if (!body || typeof body.name !== "string" || !body.name.trim()) {
    return NextResponse.json(
      { error: "Project name is required" },
      { status: 400 },
    );
  }

  const prisma = getPrisma();

  const project = await prisma.project.create({
    data: {
      userId: user.id,
      name: body.name.trim(),
      description: body.description?.trim() || null,
      framework: body.framework || "react",
    },
  });

  return NextResponse.json(project, { status: 201 });
}
