import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/github/auth";
import { createPullRequest, createBranch } from "@/lib/github/api";
import { execInContainer } from "@/lib/container/manager";

export async function POST(request: NextRequest) {
  const session = await auth();

  if (!session?.accessToken) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }

  const { sessionId, title, body, base, repoFullName } = await request.json();

  if (!sessionId || !title || !repoFullName) {
    return NextResponse.json(
      { error: "sessionId, title, and repoFullName are required" },
      { status: 400 },
    );
  }

  const [owner, repo] = repoFullName.split("/");

  try {
    // Get current branch from container
    const branchResult = await execInContainer(sessionId, "git branch --show-current");
    const currentBranch = branchResult.stdout.trim() || "main";

    // Ensure there are commits
    const statusResult = await execInContainer(sessionId, "git status --porcelain");
    if (statusResult.stdout.trim()) {
      // There are uncommitted changes - commit them first
      await execInContainer(sessionId, "git add -A");
      await execInContainer(sessionId, `git commit -m "AI changes for: ${title}"`);
    }

    // Get commit count to see if there are changes
    const logResult = await execInContainer(
      sessionId,
      `git log --oneline origin/${base || "main"}..HEAD 2>/dev/null | wc -l`,
    );

    if (logResult.stdout.trim() === "0") {
      return NextResponse.json(
        { error: "No changes to create a PR" },
        { status: 400 },
      );
    }

    // Create branch on GitHub if it doesn't exist
    try {
      await createBranch(session.accessToken, owner, repo, currentBranch, base || "main");
    } catch {
      // Branch might already exist
    }

    // Push the branch
    await execInContainer(
      sessionId,
      `git push origin ${currentBranch} --force`,
      { timeout: 30000 },
    );

    // Create the PR
    const pr = await createPullRequest(session.accessToken, owner, repo, {
      title,
      body: body || `Automated PR created by Devin clone agent`,
      head: currentBranch,
      base: base || "main",
    });

    return NextResponse.json({
      prNumber: pr.number,
      prUrl: pr.url,
      title: pr.title,
      state: pr.state,
    });
  } catch (error) {
    console.error("Failed to create PR:", error);
    return NextResponse.json(
      { error: "Failed to create pull request" },
      { status: 500 },
    );
  }
}
