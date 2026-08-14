import { Octokit } from "octokit";

export interface GitHubRepo {
  id: number;
  name: string;
  fullName: string;
  description: string | null;
  defaultBranch: string;
  isPrivate: boolean;
  url: string;
  language: string | null;
  stargazersCount: number;
  updatedAt: string;
}

export interface GitHubFileContent {
  name: string;
  path: string;
  sha: string;
  size: number;
  content: string;
  encoding: string;
}

export interface GitHubTreeItem {
  path: string;
  mode: string;
  type: string;
  sha: string;
  size?: number;
  url: string;
}

export function createOctokit(accessToken: string) {
  return new Octokit({ auth: accessToken });
}

export async function listRepos(
  accessToken: string,
  options: { page?: number; perPage?: number; sort?: string; query?: string } = {},
): Promise<GitHubRepo[]> {
  const octokit = createOctokit(accessToken);
  const { page = 1, perPage = 30, sort = "updated", query } = options;

  if (query) {
    const { data } = await octokit.rest.search.repos({
      q: `${query} user:me`,
      sort: sort as any,
      per_page: perPage,
      page,
    });
    return data.items.map(formatRepo);
  }

  const { data } = await octokit.rest.repos.listForAuthenticatedUser({
    sort: sort as any,
    per_page: perPage,
    page,
    visibility: "all",
  });

  return data.map(formatRepo);
}

export async function getRepoContents(
  accessToken: string,
  owner: string,
  repo: string,
  path: string = "",
  ref?: string,
): Promise<GitHubFileContent | GitHubTreeItem[]> {
  const octokit = createOctokit(accessToken);

  const { data } = await octokit.rest.repos.getContent({
    owner,
    repo,
    path,
    ref,
  });

  if (Array.isArray(data)) {
    return data.map((item) => ({
      path: item.path,
      mode: "100644",
      type: item.type,
      sha: item.sha,
      size: item.size ?? 0,
      url: item.url,
    }));
  }

  if (data.type !== "file") {
    throw new Error(`Path "${path}" is not a file`);
  }

  return {
    name: data.name,
    path: data.path,
    sha: data.sha,
    size: data.size ?? 0,
    content: data.content ?? "",
    encoding: data.encoding ?? "base64",
  };
}

export async function getFileContent(
  accessToken: string,
  owner: string,
  repo: string,
  path: string,
  ref?: string,
): Promise<string> {
  const octokit = createOctokit(accessToken);

  const { data } = await octokit.rest.repos.getContent({
    owner,
    repo,
    path,
    ref,
  });

  if (Array.isArray(data)) {
    throw new Error(`Path "${path}" is a directory, not a file`);
  }

  if (data.type !== "file") {
    throw new Error(`Path "${path}" is not a file`);
  }

  if (data.encoding === "base64") {
    return Buffer.from(data.content ?? "", "base64").toString("utf-8");
  }

  return data.content ?? "";
}

export async function getFileTree(
  accessToken: string,
  owner: string,
  repo: string,
  branch: string,
): Promise<GitHubTreeItem[]> {
  const octokit = createOctokit(accessToken);

  const { data: branchData } = await octokit.rest.repos.getBranch({
    owner,
    repo,
    branch,
  });

  const { data } = await octokit.rest.git.getTree({
    owner,
    repo,
    tree_sha: branchData.commit.sha,
    recursive: "true",
  });

  return data.tree.filter((item) => item.type === "blob").map((item) => ({
    path: item.path ?? "",
    mode: item.mode ?? "100644",
    type: item.type ?? "blob",
    sha: item.sha ?? "",
    size: item.size ?? 0,
    url: item.url ?? "",
  }));
}

export async function createPullRequest(
  accessToken: string,
  owner: string,
  repo: string,
  options: {
    title: string;
    body?: string;
    head: string;
    base: string;
  },
) {
  const octokit = createOctokit(accessToken);

  const { data } = await octokit.rest.pulls.create({
    owner,
    repo,
    ...options,
  });

  return {
    number: data.number,
    url: data.html_url,
    title: data.title,
    state: data.state,
  };
}

export async function createBranch(
  accessToken: string,
  owner: string,
  repo: string,
  branchName: string,
  fromBranch: string,
) {
  const octokit = createOctokit(accessToken);

  const { data: refData } = await octokit.rest.git.getRef({
    owner,
    repo,
    ref: `heads/${fromBranch}`,
  });

  const { data } = await octokit.rest.git.createRef({
    owner,
    repo,
    ref: `refs/heads/${branchName}`,
    sha: refData.object.sha,
  });

  return data.ref;
}

export async function commitFiles(
  accessToken: string,
  owner: string,
  repo: string,
  branch: string,
  files: Array<{ path: string; content: string; message: string }>,
  commitMessage: string,
) {
  const octokit = createOctokit(accessToken);

  const { data: refData } = await octokit.rest.git.getRef({
    owner,
    repo,
    ref: `heads/${branch}`,
  });

  const { data: commitData } = await octokit.rest.git.createCommit({
    owner,
    repo,
    message: commitMessage,
    tree: refData.object.sha,
    parents: [refData.object.sha],
  });

  await octokit.rest.git.updateRef({
    owner,
    repo,
    ref: `heads/${branch}`,
    sha: commitData.sha,
  });

  return commitData.sha;
}

export async function getUser(accessToken: string) {
  const octokit = createOctokit(accessToken);
  const { data } = await octokit.rest.users.getAuthenticated();
  return {
    id: data.id,
    login: data.login,
    name: data.name,
    avatarUrl: data.avatar_url,
  };
}

function formatRepo(repo: any): GitHubRepo {
  return {
    id: repo.id,
    name: repo.name,
    fullName: repo.full_name,
    description: repo.description,
    defaultBranch: repo.default_branch,
    isPrivate: repo.private,
    url: repo.html_url,
    language: repo.language,
    stargazersCount: repo.stargazers_count,
    updatedAt: repo.updated_at,
  };
}
