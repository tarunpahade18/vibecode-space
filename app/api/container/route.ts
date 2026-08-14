import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/github/auth";
import { createContainer, destroyContainer } from "@/lib/container/manager";

export async function POST(request: NextRequest) {
  const session = await auth();

  if (!session?.accessToken) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }

  const { action, sessionId } = await request.json();

  try {
    if (action === "create") {
      const container = await createContainer(sessionId || `session-${Date.now()}`);
      return NextResponse.json({
        containerId: container.id,
        status: container.status,
      });
    }

    if (action === "destroy") {
      await destroyContainer(sessionId);
      return NextResponse.json({ status: "destroyed" });
    }

    return NextResponse.json({ error: "Invalid action" }, { status: 400 });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Container operation failed" },
      { status: 500 },
    );
  }
}
