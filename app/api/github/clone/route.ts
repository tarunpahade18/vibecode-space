import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/github/auth";
import { getFileTree, getFileContent } from "@/lib/github/api";
import { createContainer } from "@/lib/container/manager";
import { getPrisma } from "@/lib/prisma";

export async function POST(request: NextRequest) {
  const session = await auth();

  if (!session?.accessToken) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }

  const { repoFullName, branch } = await request.json();

  if (!repoFullName) {
    return NextResponse.json({ error: "repoFullName is required" }, { status: 400 });
  }

  const [owner, repo] = repoFullName.split("/");

  try {
    // Create a container for this session
    const containerInfo = await createContainer(`clone-${Date.now()}`);

    // Get file tree from GitHub
    const fileTree = await getFileTree(session.accessToken, owner, repo, branch || "main");

    // Clone the repo into the container using git
    const token = session.accessToken;
    const cloneUrl = `https://${token}@github.com/${owner}/${repo}.git`;

    // We'll clone via the container's git
    const { execInContainer } = await import("@/lib/container/manager");
    await execInContainer(
      containerInfo.id,
      `git clone ${cloneUrl} . && git checkout ${branch || "main"}`,
      { timeout: 60000 },
    );

    // Get key files for context
    let readme: string | undefined;
    let packageJson: string | undefined;

    try {
      readme = await getFileContent(session.accessToken, owner, repo, "README.md", branch);
    } catch {}

    try {
      packageJson = await getFileContent(session.accessToken, owner, repo, "package.json", branch);
    } catch {}

    // Store session in DB
    const prisma = getPrisma();

    // Find or create GitHub account
    let account = await prisma.gitHubAccount.findUnique({
      where: { githubId: parseInt(session.githubId || "0") },
    });

    if (!account) {
      const { getUser } = await import("@/lib/github/api");
      const githubUser = await getUser(session.accessToken);

      account = await prisma.gitHubAccount.create({
        data: {
          userId: session.githubId || "unknown",
          githubId: githubUser.id,
          login: githubUser.login,
          name: githubUser.name,
          avatarUrl: githubUser.avatarUrl,
          accessToken: session.accessToken,
        },
      });
    }

    // Find or create repo record
    let repoRecord = await prisma.repository.findFirst({
      where: {
        accountId: account.id,
        githubRepoId: fileTree[0]?.sha ? 0 : 0, // We'll use fullName
        fullName: repoFullName,
      },
    });

    if (!repoRecord) {
      repoRecord = await prisma.repository.create({
        data: {
          accountId: account.id,
          githubRepoId: 0, // Will be updated
          fullName: repoFullName,
          name: repo,
          defaultBranch: branch || "main",
          description: null,
          isPrivate: true,
        },
      });
    }

    // Create agent session
    const agentSession = await prisma.agentSession.create({
      data: {
        accountId: account.id,
        repoId: repoRecord.id,
        containerId: containerInfo.id,
        branch: branch || "main",
        title: `Working on ${repoFullName}`,
      },
    });

    return NextResponse.json({
      sessionId: agentSession.id,
      containerId: containerInfo.id,
      fileTree: fileTree.map((f) => ({
        path: f.path,
        type: f.type,
        size: f.size,
      })),
      readme,
      packageJson: packageJson ? JSON.parse(packageJson) : undefined,
    });
  } catch (error) {
    console.error("Failed to clone repo:", error);
    return NextResponse.json(
      { error: "Failed to clone repository" },
      { status: 500 },
    );
  }
}
