import { NextRequest, NextResponse } from "next/server";

const PROD_BACKEND_HOST = "api.ruvexisolutions.com";
const APP_ENV = (process.env.NEXT_PUBLIC_APP_ENV || process.env.RUVEXI_ENV || "").trim().toLowerCase();

const BACKEND_URL =
  process.env.BACKEND_INTERNAL_URL ||
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/api\/v1\/?$/, "") ||
  (APP_ENV === "uat" ? "" : `https://${PROD_BACKEND_HOST}`);

async function proxyHandler(req: NextRequest, { params }: { params: { path: string[] } }) {
  if (APP_ENV === "uat" && (!BACKEND_URL || BACKEND_URL.includes(PROD_BACKEND_HOST))) {
    return NextResponse.json(
      { error: "UAT_CONFIG_ERROR: UAT backend URL is missing or points to production." },
      { status: 500 }
    );
  }
  const path = params.path ? params.path.join("/") : "";
  const search = req.nextUrl.search || "";
  const targetUrl = `${BACKEND_URL}/api/v1/${path}${search}`;

  const headers = new Headers();
  req.headers.forEach((value, key) => {
    // Avoid passing host or connection headers that can break upstream proxying
    if (!["host", "connection"].includes(key.toLowerCase())) {
      headers.set(key, value);
    }
  });

  let body: any = undefined;
  if (["POST", "PUT", "PATCH"].includes(req.method)) {
    try {
      body = await req.text();
    } catch {
      body = undefined;
    }
  }

  try {
    const upstreamRes = await fetch(targetUrl, {
      method: req.method,
      headers,
      body,
      // @ts-expect-error Node fetch supports duplex for streamed request bodies
      duplex: "half",
    });

    const responseData = await upstreamRes.text();
    const responseHeaders = new Headers();
    upstreamRes.headers.forEach((value, key) => {
      responseHeaders.set(key, value);
    });

    return new NextResponse(responseData, {
      status: upstreamRes.status,
      headers: responseHeaders,
    });
  } catch (err: any) {
    console.warn(`[Proxy Error] failed connecting to ${targetUrl}:`, err.message);
    return NextResponse.json(
      { error: "Backend service unreachable", detail: err.message },
      { status: 502 }
    );
  }
}

export const GET = proxyHandler;
export const POST = proxyHandler;
export const PUT = proxyHandler;
export const DELETE = proxyHandler;
export const PATCH = proxyHandler;
