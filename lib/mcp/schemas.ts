export const MCP_TOOL_SCHEMAS = [
  {
    name: "list_projects",
    description:
      "List the user's Vibecode projects with chat and environment counts. Call this first.",
    inputSchema: {
      type: "object",
      properties: {},
      additionalProperties: false,
    },
    annotations: {
      title: "List projects",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
  },
  {
    name: "create_project",
    description:
      "Create a project to group generated apps. A project is required before saving an app.",
    inputSchema: {
      type: "object",
      required: ["name"],
      properties: {
        name: { type: "string", description: "Project name." },
        description: {
          type: "string",
          description: "Optional project description.",
        },
        framework: {
          type: "string",
          enum: ["react", "nextjs", "astro", "react-native"],
          description: "Framework for the project. Defaults to react.",
        },
      },
      additionalProperties: false,
    },
    annotations: {
      title: "Create project",
      readOnlyHint: false,
      destructiveHint: false,
      idempotentHint: false,
      openWorldHint: false,
    },
  },
  {
    name: "list_chats",
    description:
      "List the app generations in a project, newest first. Use projectId from list_projects.",
    inputSchema: {
      type: "object",
      required: ["projectId"],
      properties: {
        projectId: { type: "string", description: "Project ID." },
      },
      additionalProperties: false,
    },
    annotations: {
      title: "List chats",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
  },
  {
    name: "get_chat",
    description:
      "Get a chat with its messages and generated files. Use chatId from list_chats.",
    inputSchema: {
      type: "object",
      required: ["chatId"],
      properties: {
        chatId: { type: "string", description: "Chat ID." },
      },
      additionalProperties: false,
    },
    annotations: {
      title: "Get chat",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
  },
  {
    name: "save_app",
    description:
      "Save files written by the host AI as a new app and return a shareable preview URL. Use this when the host model writes the code itself.",
    inputSchema: {
      type: "object",
      required: ["files"],
      properties: {
        title: { type: "string", description: "Short app title." },
        prompt: {
          type: "string",
          description: "The original user request, for context.",
        },
        projectId: {
          type: "string",
          description:
            "Optional project ID. A project is created automatically when omitted.",
        },
        files: {
          type: "array",
          description: "Generated source files.",
          items: {
            type: "object",
            required: ["path", "content"],
            properties: {
              path: {
                type: "string",
                description: "Relative path, e.g. src/App.tsx.",
              },
              content: {
                type: "string",
                description: "Full file contents.",
              },
            },
          },
        },
      },
      additionalProperties: false,
    },
    annotations: {
      title: "Save app",
      readOnlyHint: false,
      destructiveHint: false,
      idempotentHint: false,
      openWorldHint: false,
    },
  },
  {
    name: "publish_app",
    description:
      "Return the shareable preview URL for an existing generated app.",
    inputSchema: {
      type: "object",
      required: ["messageId"],
      properties: {
        messageId: {
          type: "string",
          description: "Assistant message ID containing the app.",
        },
      },
      additionalProperties: false,
    },
    annotations: {
      title: "Publish app",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
  },
  {
    name: "generate_app",
    description:
      "Generate a new app with Vibecode's server-side model and return the files plus a shareable preview URL. Use save_app instead when the host model writes the code.",
    inputSchema: {
      type: "object",
      required: ["prompt"],
      properties: {
        prompt: {
          type: "string",
          description: "Description of the app to generate.",
        },
        projectId: {
          type: "string",
          description: "Optional project ID.",
        },
        model: {
          type: "string",
          description: "Optional model ID. Defaults to the app's default model.",
        },
        title: { type: "string", description: "Optional app title." },
      },
      additionalProperties: false,
    },
    annotations: {
      title: "Generate app",
      readOnlyHint: false,
      destructiveHint: false,
      idempotentHint: false,
      openWorldHint: false,
    },
  },
] as const;
