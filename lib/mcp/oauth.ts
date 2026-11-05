import { createHash, createHmac, timingSafeEqual } from "node:crypto";

const OAUTH_SECRET =
  process.env.MCP_OAUTH_SECRET?.trim() ||
  process.env.CLERK_SECRET_KEY?.trim() ||
  process.env.VIBE_ENV_ENCRYPTION_KEY?.trim() ||
  "vibecode-mcp-oauth-dev-secret";

export const OAUTH_SCOPE = "mcp";

export type OAuthClient = {
  clientId: string;
  clientName: string;
  redirectUris: string[];
  tokenEndpointAuthMethod: string;
};

export type OAuthCode = {
  userId: string;
  clientId: string;
  redirectUri: string;
  codeChallenge: string;
  scope: string;
};

function base64url(value: string | Buffer) {
  return Buffer.from(value).toString("base64url");
}

function signature(value: string) {
  return createHmac("sha256", OAUTH_SECRET).update(value).digest("base64url");
}

function encode(payload: Record<string, unknown>, ttlSeconds: number) {
  const body = base64url(
    JSON.stringify({
      ...payload,
      exp: Math.floor(Date.now() / 1000) + ttlSeconds,
    }),
  );

  return `${body}.${signature(body)}`;
}

function decode<T>(token: string): T | null {
  const [body, provided] = token.split(".");
  if (!body || !provided) return null;

  const expected = signature(body);
  const providedBuffer = Buffer.from(provided);
  const expectedBuffer = Buffer.from(expected);

  if (
    providedBuffer.length !== expectedBuffer.length ||
    !timingSafeEqual(providedBuffer, expectedBuffer)
  ) {
    return null;
  }

  try {
    const payload = JSON.parse(
      Buffer.from(body, "base64url").toString("utf8"),
    ) as T & { exp?: number };

    if (typeof payload.exp === "number" && payload.exp < Date.now() / 1000) {
      return null;
    }

    return payload;
  } catch {
    return null;
  }
}

export function verifyPkce(codeVerifier: string, codeChallenge: string) {
  const actual = createHash("sha256")
    .update(codeVerifier)
    .digest("base64url");

  return actual === codeChallenge;
}

export function createClientId({
  clientName,
  redirectUris,
  tokenEndpointAuthMethod,
}: {
  clientName: string;
  redirectUris: string[];
  tokenEndpointAuthMethod: string;
}) {
  return encode(
    {
      kind: "oauth_client",
      client_name: clientName,
      redirect_uris: redirectUris,
      token_endpoint_auth_method: tokenEndpointAuthMethod,
    },
    365 * 24 * 60 * 60,
  );
}

export function verifyClientId(clientId: string): OAuthClient | null {
  const payload = decode<{
    kind?: string;
    client_name?: string;
    redirect_uris?: unknown;
    token_endpoint_auth_method?: string;
  }>(clientId);

  if (
    !payload ||
    payload.kind !== "oauth_client" ||
    !Array.isArray(payload.redirect_uris)
  ) {
    return null;
  }

  return {
    clientId,
    clientName:
      typeof payload.client_name === "string"
        ? payload.client_name
        : "MCP client",
    redirectUris: payload.redirect_uris.filter(
      (uri): uri is string => typeof uri === "string",
    ),
    tokenEndpointAuthMethod:
      typeof payload.token_endpoint_auth_method === "string"
        ? payload.token_endpoint_auth_method
        : "none",
  };
}

export function createAuthorizationCode(code: OAuthCode) {
  return encode(
    {
      kind: "oauth_code",
      userId: code.userId,
      client_id: code.clientId,
      redirect_uri: code.redirectUri,
      code_challenge: code.codeChallenge,
      scope: code.scope,
    },
    5 * 60,
  );
}

export function verifyAuthorizationCode(code: string): OAuthCode | null {
  const payload = decode<{
    kind?: string;
    userId?: string;
    client_id?: string;
    redirect_uri?: string;
    code_challenge?: string;
    scope?: string;
  }>(code);

  if (
    !payload ||
    payload.kind !== "oauth_code" ||
    typeof payload.userId !== "string" ||
    typeof payload.client_id !== "string" ||
    typeof payload.redirect_uri !== "string" ||
    typeof payload.code_challenge !== "string"
  ) {
    return null;
  }

  return {
    userId: payload.userId,
    clientId: payload.client_id,
    redirectUri: payload.redirect_uri,
    codeChallenge: payload.code_challenge,
    scope:
      typeof payload.scope === "string" ? payload.scope : OAUTH_SCOPE,
  };
}
