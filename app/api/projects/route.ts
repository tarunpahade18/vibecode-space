import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { getUserProjects, createProject } from "@/lib/db/project";

export async function GET(request: NextRequest) {
  const { user, response } = await requireAuth(request);
  if (response) return response;

  const projects = await getUserProjects(user.id);
  return NextResponse.json(projects);
}

export async function POST(request: NextRequest) {
  const { user, response } = await requireAuth(request);
  if (response) return response;

  const body = await request.json();
  const { name, description, framework } = body;

  if (!name || typeof name !== "string") {
    return NextResponse.json({ error: "Name is required" }, { status: 400 });
  }

  const project = await createProject({
    userId: user.id,
    name,
    description,
    framework,
  });

  return NextResponse.json(project, { status: 201 });
}
