import { createHmac } from "node:crypto";
import { isIP } from "node:net";
import { NextRequest, NextResponse } from "next/server";
type HttpMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
export function backendBase() {
  const value = process.env.API_URL ?? process.env.NEXT_PUBLIC_API_URL;
  if (!value && process.env.NODE_ENV === "production")
    throw new Error("API_URL must be configured");
  return (value ?? "http://127.0.0.1:8080/api/v1").replace(/\/+$/, "");
}
export function frontendCookie(cookie: string) {
  // Cookie paths belong to this application's public route space.
  return cookie
    .replace(/Path=\/api\/v1\/admin(?=;|$)/gi, "Path=/api/admin")
    .replace(/Path=\/api\/v1\/affiliate(?=;|$)/gi, "Path=/api/affiliate");
}
/**
 * The visitor's IP as seen by this website's host. The backend can't see it
 * (every request it gets comes from this server), so it is passed along,
 * signed with PROXY_SHARED_SECRET so nobody else can forge it. The backend
 * uses it for sign-in lockouts and rate limits.
 */
function visitorIP(req: NextRequest): string | undefined {
  const candidates = [
    req.headers.get("x-real-ip"),
    req.headers.get("x-forwarded-for")?.split(",")[0],
  ];
  for (const raw of candidates) {
    const ip = raw?.trim();
    if (ip && isIP(ip)) return ip;
  }
  return undefined;
}

function signVisitorIP(req: NextRequest, headers: Headers) {
  const secret = process.env.PROXY_SHARED_SECRET;
  if (!secret || secret.length < 32) return;
  // The site key marks every call as coming from the website's server.
  headers.set("x-oga-site", secret);
  const ip = visitorIP(req);
  if (!ip) return;
  const stamp = Math.floor(Date.now() / 1000).toString();
  const signature = createHmac("sha256", secret).update(`${stamp}\n${ip}`).digest("hex");
  headers.set("x-oga-client-ip", ip);
  headers.set("x-oga-client-time", stamp);
  headers.set("x-oga-client-signature", signature);
}

export async function proxyRequest(
  req: NextRequest,
  path: string,
  method: HttpMethod = "POST",
  { multipart = false }: { multipart?: boolean } = {},
) {
  try {
    if (method !== "GET") {
      const origin = req.headers.get("origin");
      const expected = process.env.FRONTEND_ORIGIN ?? req.nextUrl.origin;
      if (
        req.headers.get("sec-fetch-site") === "cross-site" ||
        (origin && origin !== expected)
      )
        return NextResponse.json(
          { message: "Request origin is not allowed" },
          { status: 403 },
        );
    }
    const target = new URL(backendBase() + path);
    target.search = req.nextUrl.search;
    const headers = new Headers();
    for (const name of [
      "authorization",
      "cookie",
      "accept",
      "x-idempotency-key",
      "x-turnstile-token",
    ]) {
      const value = req.headers.get(name);
      if (value) headers.set(name, value);
    }
    signVisitorIP(req, headers);
    let body: BodyInit | undefined;
    if (method !== "GET") {
      if (Number(req.headers.get("content-length") ?? 0) > 30 * 1024 * 1024)
        return NextResponse.json(
          { success: false, message: "Upload exceeds 30 MB" },
          { status: 413 },
        );
      if (multipart) {
        const form = await req.formData();
        let size = 0;
        for (const value of form.values())
          size += typeof value === "string" ? value.length : value.size;
        if (size > 30 * 1024 * 1024)
          return NextResponse.json(
            { success: false, message: "Upload exceeds 30 MB" },
            { status: 413 },
          );
        body = form;
      } else {
        headers.set("content-type", "application/json");
        body = (await req.text()) || undefined;
        if (body && new TextEncoder().encode(body).length > 30 * 1024 * 1024)
          return NextResponse.json(
            { message: "Request exceeds 30 MB" },
            { status: 413 },
          );
      }
    }
    const signal = AbortSignal.any([
      req.signal,
      AbortSignal.timeout(multipart ? 65_000 : 25_000),
    ]);
    const upstream = await fetch(target, {
      method,
      headers,
      body,
      signal,
      cache: "no-store",
      redirect: "manual",
    });
    const output = new Headers({ "cache-control": "no-store" });
    for (const name of [
      "content-type",
      "content-disposition",
      "retry-after",
      "x-ratelimit-limit",
      "x-ratelimit-remaining",
      "x-ratelimit-reset",
      "location",
    ]) {
      const value = upstream.headers.get(name);
      if (value) output.set(name, value);
    }
    for (const cookie of upstream.headers.getSetCookie())
      output.append("set-cookie", frontendCookie(cookie));
    return new NextResponse(upstream.body, {
      status: upstream.status,
      headers: output,
    });
  } catch (error) {
    const timedOut =
      error instanceof Error &&
      ["TimeoutError", "AbortError"].includes(error.name);
    return NextResponse.json(
      {
        success: false,
        message: timedOut
          ? "Request timed out. Check the transaction before retrying."
          : "The service is temporarily unavailable.",
      },
      { status: timedOut ? 504 : 502 },
    );
  }
}
