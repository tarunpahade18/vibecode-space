---
name: get-started
description: Save AI-written apps in Vibecode Space and return a preview link.
---

# Vibecode Space

Vibecode Space stores web apps and renders them in a sandboxed browser preview.

## Recommended flow

1. Call `list_projects` to see the user's projects.
2. Call `create_project` if the user needs a new project.
3. When the host AI writes the code, call `save_app` with:
   - `title`
   - `prompt`
   - `projectId`
   - `files`: an array of `{ "path": "src/App.tsx", "content": "..." }`
4. Return the `previewUrl` to the user.
5. Use `publish_app` to fetch the preview URL again for an existing message.

## Generating instead of writing files

If the user wants Vibecode to generate the app, call `generate_app` with a
prompt. It uses the server's configured model, saves the result, and returns a
preview URL.

## Boundaries

- Do not run shell commands; there is no server-side execution tool.
- Do not access another user's projects.
- Do not delete projects.
- Preview rendering happens in a sandboxed iframe; generated code must be a
  React app using the supported preview stack.
