import { execInContainer } from "@/lib/container/manager";

export interface RepoContext {
  tree: string;
  readme?: string;
  packageJson?: string;
  structure: string[];
}

export async function buildRepoContext(sessionId: string): Promise<RepoContext> {
  const treeResult = await execInContainer(
    sessionId,
    'find . -maxdepth 3 -not -path "*/node_modules/*" -not -path "*/.git/*" -not -path "*/dist/*" -not -path "*/.next/*" | sort | head -100',
  );

  let readme: string | undefined;
  try {
    const readmeResult = await execInContainer(sessionId, "cat README.md 2>/dev/null || cat readme.md 2>/dev/null || echo ''");
    if (readmeResult.exitCode === 0 && readmeResult.stdout.trim()) {
      readme = readmeResult.stdout.slice(0, 3000);
    }
  } catch {}

  let packageJson: string | undefined;
  try {
    const pkgResult = await execInContainer(sessionId, "cat package.json 2>/dev/null || echo ''");
    if (pkgResult.exitCode === 0 && pkgResult.stdout.trim()) {
      packageJson = pkgResult.stdout.slice(0, 2000);
    }
  } catch {}

  const structure = treeResult.stdout
    .split("\n")
    .filter((line) => line.trim())
    .map((line) => line.replace(/^\.\//, ""));

  return {
    tree: treeResult.stdout,
    readme,
    packageJson,
    structure,
  };
}

export async function getFileContext(
  sessionId: string,
  paths: string[],
): Promise<string> {
  const contexts: string[] = [];

  for (const path of paths) {
    try {
      const result = await execInContainer(sessionId, `cat "${path}" 2>/dev/null | head -200`);
      if (result.exitCode === 0 && result.stdout.trim()) {
        contexts.push(`### ${path}\n\`\`\`\n${result.stdout}\n\`\`\``);
      }
    } catch {}
  }

  return contexts.join("\n\n");
}

export async function getRelevantFiles(
  sessionId: string,
  query: string,
): Promise<string[]> {
  // Simple heuristic: find files that might be relevant to the query
  const searchResult = await execInContainer(
    sessionId,
    `grep -rli "${query}" --include="*.ts" --include="*.tsx" --include="*.js" --include="*.jsx" --include="*.json" --include="*.md" . 2>/dev/null | grep -v node_modules | grep -v .git | head -10`,
  );

  return searchResult.stdout.split("\n").filter((f) => f.trim());
}
