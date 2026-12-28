import { NextResponse } from "next/server";
import {
  fetchPublishedDestinationBySlug,
  fetchPublishedDestinations,
} from "@/services/catalog.service";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const slug = searchParams.get("slug");

  if (slug) {
    const res = await fetchPublishedDestinationBySlug(slug);
    if (!res.data || res.data.status !== "published") {
      return NextResponse.json(
        { ok: false, error: "Destination not found." },
        { status: 404 }
      );
    }
    return NextResponse.json({ ok: true, data: res.data, source: res.source });
  }

  const res = await fetchPublishedDestinations();
  const publishedOnly = res.data.filter((d) => d.status === "published");
  return NextResponse.json({ ok: true, data: publishedOnly, source: res.source });
}
