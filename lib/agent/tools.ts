import { execInContainer } from "@/lib/container/manager";

export interface ToolDefinition {
  name: string;
  description: string;
  parameters: {
    type: "object";
    properties: Record<string, {
      type: string;
      description: string;
      enum?: string[];
    }>;
    required: string[];
  };
}

export interface ToolCall {
  id: string;
  name: string;
  arguments: Record<string, string>;
}

export interface ToolResult {
  toolCallId: string;
  name: string;
  output: string;
  isError: boolean;
}

export const AGENT_TOOLS: ToolDefinition[] = [
  {
    name: "read_file",
    description: "Read the contents of a file from the workspace",
    parameters: {
      type: "object",
      properties: {
        path: { type: "string", description: "Relative path to the file from workspace root" },
      },
      required: ["path"],
    },
  },
  {
    name: "write_file",
    description: "Write content to a file in the workspace. Creates the file if it doesn't exist.",
    parameters: {
      type: "object",
      properties: {
        path: { type: "string", description: "Relative path to the file from workspace root" },
        content: { type: "string", description: "The full content to write to the file" },
      },
      required: ["path", "content"],
    },
  },
  {
    name: "edit_file",
    description: "Replace a specific string in a file with new content",
    parameters: {
      type: "object",
      properties: {
        path: { type: "string", description: "Relative path to the file" },
        old_string: { type: "string", description: "The exact string to find and replace" },
        new_string: { type: "string", description: "The replacement string" },
      },
      required: ["path", "old_string", "new_string"],
    },
  },
  {
    name: "run_command",
    description: "Execute a shell command in the workspace. Use for installing packages, running tests, building, etc.",
    parameters: {
      type: "object",
      properties: {
        command: { type: "string", description: "The shell command to execute" },
        workdir: { type: "string", description: "Working directory relative to workspace root (default: .)" },
      },
      required: ["command"],
    },
  },
  {
    name: "list_files",
    description: "List files and directories in a path",
    parameters: {
      type: "object",
      properties: {
        path: { type: "string", description: "Relative directory path (default: .)" },
        recursive: { type: "string", description: "Whether to list recursively (true/false, default: false)" },
      },
      required: [],
    },
  },
  {
    name: "search_code",
    description: "Search for a pattern in the codebase using grep",
    parameters: {
      type: "object",
      properties: {
        pattern: { type: "string", description: "The search pattern (regex supported)" },
        path: { type: "string", description: "Directory to search in (default: .)" },
        file_pattern: { type: "string", description: "File pattern to include (e.g. *.ts, *.tsx)" },
      },
      required: ["pattern"],
    },
  },
  {
    name: "git_status",
    description: "Show the working tree status",
    parameters: {
      type: "object",
      properties: {},
      required: [],
    },
  },
  {
    name: "git_diff",
    description: "Show changes in the working tree or between commits",
    parameters: {
      type: "object",
      properties: {
        target: { type: "string", description: "Target to diff against (default: working tree vs staging)" },
      },
      required: [],
    },
  },
  {
    name: "git_commit",
    description: "Stage all changes and create a commit",
    parameters: {
      type: "object",
      properties: {
        message: { type: "string", description: "The commit message" },
      },
      required: ["message"],
    },
  },
  {
    name: "git_branch",
    description: "Create or switch to a git branch",
    parameters: {
      type: "object",
      properties: {
        name: { type: "string", description: "Branch name" },
        action: { type: "string", description: "Action: create, switch, or list", enum: ["create", "switch", "list"] },
      },
      required: ["action"],
    },
  },
  {
    name: "git_push",
    description: "Push commits to the remote repository",
    parameters: {
      type: "object",
      properties: {
        branch: { type: "string", description: "Branch to push (default: current branch)" },
      },
      required: [],
    },
  },
  {
    name: "create_pr",
    description: "Create a GitHub Pull Request with the current changes",
    parameters: {
      type: "object",
      properties: {
        title: { type: "string", description: "PR title" },
        body: { type: "string", description: "PR description" },
        base: { type: "string", description: "Base branch to merge into (default: main)" },
      },
      required: ["title"],
    },
  },
  {
    name: "web_search",
    description: "Search the web for documentation or information",
    parameters: {
      type: "object",
      properties: {
        query: { type: "string", description: "The search query" },
      },
      required: ["query"],
    },
  },
];

export async function executeTool(
  tool: ToolCall,
  sessionId: string,
  githubToken?: string,
): Promise<ToolResult> {
  try {
    let output: string;

    switch (tool.name) {
      case "read_file": {
        const result = await execInContainer(sessionId, `cat "${tool.arguments.path}"`);
        output = result.exitCode === 0 ? result.stdout : `Error: ${result.stderr}`;
        break;
      }

      case "write_file": {
        const content = tool.arguments.content
          .replace(/'/g, "'\\''")
          .replace(/\n/g, "\\n");
        await execInContainer(sessionId, `mkdir -p "$(dirname "${tool.arguments.path}")"`);
        const result = await execInContainer(
          sessionId,
          `echo '${content}' > "${tool.arguments.path}"`,
        );
        output = result.exitCode === 0
          ? `File ${tool.arguments.path} written successfully`
          : `Error: ${result.stderr}`;
        break;
      }

      case "edit_file": {
        // Use sed for in-place replacement
        const oldStr = tool.arguments.old_string.replace(/[/]/g, "\\/").replace(/\n/g, "\\n");
        const newStr = tool.arguments.new_string.replace(/[/]/g, "\\/").replace(/\n/g, "\\n");
        const result = await execInContainer(
          sessionId,
          `sed -i 's/${oldStr}/${newStr}/g' "${tool.arguments.path}"`,
        );
        output = result.exitCode === 0
          ? `File ${tool.arguments.path} edited successfully`
          : `Error: ${result.stderr}`;
        break;
      }

      case "run_command": {
        const workdir = tool.arguments.workdir || ".";
        const result = await execInContainer(
          sessionId,
          tool.arguments.command,
          { workdir: `/workspace/${workdir}`, timeout: 120000 },
        );
        output = result.stdout;
        if (result.stderr) output += `\nSTDERR: ${result.stderr}`;
        if (result.exitCode !== 0) output += `\nExit code: ${result.exitCode}`;
        break;
      }

      case "list_files": {
        const path = tool.arguments.path || ".";
        const recursive = tool.arguments.recursive === "true" ? "R" : "";
        const result = await execInContainer(
          sessionId,
          `find "${path}" -maxdepth ${recursive ? "999" : "1"} -not -path '*/node_modules/*' -not -path '*/.git/*' | sort`,
        );
        output = result.stdout;
        break;
      }

      case "search_code": {
        const path = tool.arguments.path || ".";
        const filePattern = tool.arguments.file_pattern ? `--include="${tool.arguments.file_pattern}"` : "";
        const result = await execInContainer(
          sessionId,
          `grep -rn ${filePattern} "${tool.arguments.pattern}" "${path}" --exclude-dir=node_modules --exclude-dir=.git | head -50`,
        );
        output = result.exitCode === 0 ? result.stdout : "No matches found";
        break;
      }

      case "git_status": {
        const result = await execInContainer(sessionId, "git status --short");
        output = result.stdout || "No changes";
        break;
      }

      case "git_diff": {
        const target = tool.arguments.target || "";
        const result = await execInContainer(sessionId, `git diff ${target}`);
        output = result.stdout || "No changes";
        break;
      }

      case "git_commit": {
        await execInContainer(sessionId, "git add -A");
        const result = await execInContainer(
          sessionId,
          `git commit -m "${tool.arguments.message}"`,
        );
        output = result.stdout || result.stderr || "Committed";
        break;
      }

      case "git_branch": {
        let result;
        switch (tool.arguments.action) {
          case "create":
            result = await execInContainer(sessionId, `git checkout -b "${tool.arguments.name}"`);
            break;
          case "switch":
            result = await execInContainer(sessionId, `git checkout "${tool.arguments.name}"`);
            break;
          case "list":
            result = await execInContainer(sessionId, "git branch");
            break;
          default:
            result = { stdout: "", stderr: "Invalid action", exitCode: 1 };
        }
        output = result.stdout || result.stderr;
        break;
      }

      case "git_push": {
        const branch = tool.arguments.branch || "";
        const result = await execInContainer(sessionId, `git push origin ${branch}`);
        output = result.stdout || result.stderr || "Pushed successfully";
        break;
      }

      case "create_pr": {
        output = "PR creation requires GitHub API integration. Use the /api/github/pr endpoint.";
        break;
      }

      case "web_search": {
        output = "Web search not available in container. Consider using documentation sites directly.";
        break;
      }

      default:
        output = `Unknown tool: ${tool.name}`;
    }

    return {
      toolCallId: tool.id,
      name: tool.name,
      output: output.slice(0, 10000), // Truncate very long outputs
      isError: false,
    };
  } catch (error) {
    return {
      toolCallId: tool.id,
      name: tool.name,
      output: `Error executing ${tool.name}: ${error instanceof Error ? error.message : String(error)}`,
      isError: true,
    };
  }
}
