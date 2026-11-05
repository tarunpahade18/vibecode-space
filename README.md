<a href="https://www.llamacoder.io">
  <img alt="Llama Coder" src="./public/og-image.png">
  <h1 align="center">Llama Coder</h1>
</a>

<p align="center">
  An open source Claude Artifacts – generate small apps with one prompt. Powered by Llama 3 on Together.ai.
</p>

## Tech stack

- [Llama 3.1 405B](https://ai.meta.com/blog/meta-llama-3-1/) from Meta for the LLM
- [Together AI](https://togetherai.link/?utm_source=llamacoder&utm_medium=referral&utm_campaign=example-app) for LLM inference
- [Sandpack](https://sandpack.codesandbox.io/) for the code sandbox
- Next.js app router with Tailwind
- Helicone for observability
- Plausible for website analytics

## Cloning & running

1. Clone the repo: `git clone https://github.com/Nutlope/llamacoder`
2. Create a `.env` file and add your API keys:
   - **[Together AI API key](https://dub.sh/together-ai/?utm_source=example-app\&utm_medium=llamacoder\&utm_campaign=llamacoder-app-signup)**: `TOGETHER_API_KEY=<your_together_ai_api_key>`
   - **[CSB API key](https://codesandbox.io/signin)**: `CSB_API_KEY=<your_csb_api_key>`
   - **Database URL**: Use [Neon](https://neon.tech) to set up your PostgreSQL database and add the Prisma connection string: `DATABASE_URL=<your_database_url>`
3. Run `npm install` and `npm run dev` to install dependencies and run locally

## MCP server

The app exposes an MCP server at:

```text
https://www.vibecodeai.space/api/mcp
```

### Auth

OpenAI/Muse clients use OAuth:

- Discovery: `https://www.vibecodeai.space/.well-known/oauth-authorization-server`
- Resource metadata: `https://www.vibecodeai.space/.well-known/oauth-protected-resource`
- Dynamic client registration: `https://www.vibecodeai.space/api/oauth/register`
- Authorize: `https://www.vibecodeai.space/api/oauth/authorize`
- Token: `https://www.vibecodeai.space/api/oauth/token`

Set `OPENAI_APPS_CHALLENGE_TOKEN` to the exact token shown in the OpenAI
portal's domain-verification panel. It is served at:

```text
https://www.vibecodeai.space/.well-known/openai-apps-challenge
```

For Cursor/Claude, you can still use an API key. Sign in and open:

```text
https://www.vibecodeai.space/api/mcp/key
```

Copy the returned `vk_...` key. Send it as:

```text
Authorization: Bearer vk_...
```

Or put it directly in the MCP URL:

```text
https://www.vibecodeai.space/api/mcp?key=vk_...
```

### Tools

- `list_projects`
- `create_project`
- `list_chats`
- `get_chat`
- `save_app` — save files written by the host AI
- `publish_app` — return the shareable preview URL
- `generate_app` — generate with Vibecode's server-side model

`save_app` stores the files and returns:

```json
{
  "chatId": "...",
  "messageId": "...",
  "previewUrl": "https://www.vibecodeai.space/share/v2/..."
}
```

The preview is rendered by the existing esbuild-wasm + sandboxed iframe pipeline.

### Plugin package

```text
plugin-package/
├── plugin.json
├── mcp.json
├── skills/get-started/SKILL.md
└── assets/logo.png, icon.png
```

Build the ZIP:

```bash
pnpm plugin:zip
```

Upload `vibecode-plugin.zip` to Muse or the OpenAI plugin portal.

> OpenAI's portal rejects `api_key` MCP auth. The package uses OAuth with
> dynamic client registration at the original MCP URL. Keep the URL unchanged:
> `https://www.vibecodeai.space/api/mcp`.

## Contributing

For contributing to the repo, please see the [contributing guide](./CONTRIBUTING.md)
