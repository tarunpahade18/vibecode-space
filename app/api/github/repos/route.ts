import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/github/auth";
import { listRepos } from "@/lib/github/api";

export async function GET(request: NextRequest) {
  const session = await auth();

  if (!session?.accessToken) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }

  const searchParams = request.nextUrl.searchParams;
  const query = searchParams.get("query") || undefined;
  const page = parseInt(searchParams.get("page") || "1");
  const perPage = parseInt(searchParams.get("perPage") || "30");

  try {
    const repos = await listRepos(session.accessToken, {
      query,
      page,
      perPage,
    });

    return NextResponse.json({ repos });
  } catch (error) {
    console.error("Failed to list repos:", error);
    return NextResponse.json(
      { error: "Failed to list repositories" },
      { status: 500 },
    );
  }
}
