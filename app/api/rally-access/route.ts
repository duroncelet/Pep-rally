import { findConcept } from "../../catalog";
import { purchasedRallyAccess } from "../../pdf-access";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const slug = new URL(request.url).searchParams.get("slug") ?? "";
  if (!findConcept(slug)) return Response.json({ error: "Rally not found" }, { status: 404 });

  return Response.json(await purchasedRallyAccess(slug), { headers: { "Cache-Control": "private, no-store" } });
}
