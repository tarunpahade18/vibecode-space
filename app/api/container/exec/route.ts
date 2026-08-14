import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/github/auth";
import { execInContainer } from "@/lib/container/manager";

export async function POST(request: NextRequest) {
  const session = await auth();

  if (!session?.accessToken) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }

  const { sessionId, command, workdir } = await request.json();

  if (!sessionId || !command) {
    return NextResponse.json(
      { error: "sessionId and command are required" },
      { status: 400 },
    );
  }

  try {
    const result = await execInContainer(sessionId, command, {
      workdir: workdir || "/workspace",
      timeout: 120000,
    });

    return NextResponse.json({
      stdout: result.stdout,
      stderr: result.stderr,
      exitCode: result.exitCode,
    });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Command failed" },
      { status: 500 },
    );
  }
}
