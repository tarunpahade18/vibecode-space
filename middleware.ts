import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";

const isPublicRoute = createRouteMatcher([
  "/",
  "/sign-in(.*)",
  "/sign-up(.*)",
  "/pricing",
  "/games(.*)",
  "/share(.*)",
  "/legal(.*)",
  "/api/webhook(.*)",
  "/api/health",
  "/api/mcp(.*)",
  "/api/oauth(.*)",
  "/api/mobile(.*)",
  "/.well-known(.*)",
  "/api/og(.*)",
]);

function withCors(response: NextResponse) {
  response.headers.set("Access-Control-Allow-Origin", "*");
  response.headers.set(
    "Access-Control-Allow-Methods",
    "GET, POST, PUT, PATCH, DELETE, OPTIONS",
  );
  response.headers.set(
    "Access-Control-Allow-Headers",
    "Content-Type, Authorization, X-Dev-User-Id",
  );
  return response;
}

export default clerkMiddleware(async (auth, request) => {
  const { pathname } = request.nextUrl;

  if (pathname.startsWith("/api") && request.method === "OPTIONS") {
    return withCors(new NextResponse(null, { status: 204 }));
  }

  if (!isPublicRoute(request)) {
    await auth.protect();
  }

  if (pathname.startsWith("/api")) {
    return withCors(NextResponse.next());
  }

  return NextResponse.next();
});

export const config = {
  matcher: [
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    "/(api|trpc)(.*)",
  ],
};
