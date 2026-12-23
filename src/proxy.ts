import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { CANONICAL_HOST } from "@/lib/site";

const PRODUCTION_ALIAS = "uk-comp-aggregator-frontend.vercel.app";

const COMPETITION_UUID_PATH =
  /^\/competitions\/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\/?$/i;

async function fetchCompetitionSlug(id: string): Promise<string | null> {
  const apiUrl = process.env.NEXT_PUBLIC_API_URL;
  if (!apiUrl) return null;

  try {
    const response = await fetch(`${apiUrl}/competitions/${id}`, {
      method: "GET",
      next: { revalidate: 3600 },
    });

    if (!response.ok) return null;

    const data = (await response.json()) as { slug?: string | null };
    return typeof data.slug === "string" && data.slug ? data.slug : null;
  } catch {
    return null;
  }
}

export async function proxy(request: NextRequest) {
  const host = (request.headers.get("host") || "").toLowerCase().split(":")[0];

  if (host === PRODUCTION_ALIAS) {
    const url = request.nextUrl.clone();
    url.protocol = "https";
    url.host = CANONICAL_HOST;
    url.port = "";
    return NextResponse.redirect(url, 308);
  }

  const uuidMatch = request.nextUrl.pathname.match(COMPETITION_UUID_PATH);

  if (uuidMatch) {
    const competitionSlug = await fetchCompetitionSlug(uuidMatch[1]);

    if (competitionSlug) {
      const slugUrl = request.nextUrl.clone();
      slugUrl.pathname = `/competitions/${competitionSlug}`;
      return NextResponse.redirect(slugUrl, 308);
    }
  }

  const response = NextResponse.next();

  if (host.endsWith(".vercel.app")) {
    response.headers.set("X-Robots-Tag", "noindex, nofollow");
  }

  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.svg$).*)"],
};
