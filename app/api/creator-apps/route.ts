import { and, count, desc, eq, inArray, sum } from "drizzle-orm";
import { getChatGPTUser, chatGPTSignInPath } from "../../chatgpt-auth";
import { getDb } from "../../../db";
import { creatorUrl, validateLiveListing, canPublishListing } from "../../creator-listing";
import { creatorApps, purchases } from "../../../db/schema";

export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getChatGPTUser();
  if (!user) return Response.json({ error: "Sign in required", signIn: chatGPTSignInPath("/build") }, { status: 401 });
  const apps = await getDb().select().from(creatorApps).where(eq(creatorApps.creatorUserId, user.userId)).orderBy(desc(creatorApps.updatedAt));
  const toolSlugs = apps.map((app) => `creator-app:${app.id}`);
  const saleRows = toolSlugs.length ? await getDb().select({ toolSlug: purchases.toolSlug, sales: count(), revenueCents: sum(purchases.creatorEarningsCents) }).from(purchases).where(and(inArray(purchases.toolSlug, toolSlugs), eq(purchases.status, "paid_and_unlocked"))).groupBy(purchases.toolSlug) : [];
  return Response.json({ apps: apps.map((app) => { const row = saleRows.find((sale) => sale.toolSlug === `creator-app:${app.id}`); return { ...app, analytics: { sales: row?.sales ?? 0, earningsCents: Number(row?.revenueCents ?? 0) } }; }) });
}

export async function POST(request: Request) {
  const user = await getChatGPTUser();
  if (!user) return Response.json({ error: "Sign in required", signIn: chatGPTSignInPath("/build") }, { status: 401 });
  const body = await request.json() as { name?:string; problem?:string; outcome?:string; proof?:string; accessModel?:string; price?:number; sourceType?:string; sourceUrl?:string; sourceFileKey?:string; builderSpec?:string };
  if (![body.name,body.problem,body.outcome,body.proof].every(value=>typeof value==="string"&&value.trim())) return Response.json({ error: "Complete the app brief" }, { status: 400 });
  if(body.accessModel==="paid") return Response.json({error:"Only free listings can launch today. Paid selling is not open yet."},{status:409});
  const now = new Date();
  const sourceType = ["live", "code", "guided"].includes(body.sourceType ?? "") ? body.sourceType! : "guided";
  const live = sourceType === "live" ? validateLiveListing(body) : null;
  if (live && !live.ok) return Response.json({ error: live.error }, { status: 400 });
  if (sourceType === "code" && !(typeof body.sourceFileKey==="string"&&body.sourceFileKey.startsWith(`creator-sources/${user.userId}/`))) return Response.json({ error: "Upload the app files first" }, { status: 400 });
  const app = { id: crypto.randomUUID(), creatorUserId: user.userId, creatorEmail: user.email, creatorName: user.fullName || "Pep Rally maker", name: body.name!.trim(), problem: body.problem!.trim(), outcome: body.outcome!.trim(), proof: body.proof!.trim(), accessModel: body.accessModel === "paid" ? "paid" : "free", priceCents: body.accessModel === "paid" ? Math.max(100, Math.round((body.price ?? 0) * 100)) : 0, stage: sourceType === "guided" ? "draft" : "submitted", sourceType, sourceUrl: sourceType === "live" ? creatorUrl(body.sourceUrl) : null, sourceFileKey: sourceType === "code" ? body.sourceFileKey || null : null, builderSpec: sourceType === "guided" ? body.builderSpec?.trim() || null : null, createdAt: now, updatedAt: now };
  await getDb().insert(creatorApps).values(app);
  return Response.json({ app }, { status: 201 });
}

export async function PATCH(request: Request) {
  const user = await getChatGPTUser();
  if (!user) return Response.json({ error: "Sign in required", signIn: chatGPTSignInPath("/build") }, { status: 401 });
  const body = await request.json() as { id?: string; action?: string; name?:string; problem?:string; outcome?:string; proof?:string; sourceUrl?:string };
  if (!body.id || !["publish", "unpublish", "edit"].includes(body.action || "")) return Response.json({ error: "Choose a valid listing action" }, { status: 400 });
  const db = getDb();
  const [app] = await db.select().from(creatorApps).where(and(eq(creatorApps.id, body.id), eq(creatorApps.creatorUserId, user.userId))).limit(1);
  if (!app) return Response.json({ error: "Rally not found" }, { status: 404 });
  if (body.action === "edit") {
    if (app.stage === "published" || app.sourceType !== "live") return Response.json({ error: "Unpublish your live app before editing the listing." }, { status: 409 });
    const validated = validateLiveListing(body);
    if (!validated.ok) return Response.json({ error: validated.error }, { status: 400 });
    await db.update(creatorApps).set({ ...validated.listing, updatedAt: new Date() }).where(and(eq(creatorApps.id, app.id),eq(creatorApps.creatorUserId,user.userId),eq(creatorApps.stage,app.stage)));
    return Response.json({ ok: true, stage: app.stage });
  }
  if (body.action === "publish" && (app.sourceType !== "live" || !creatorUrl(app.sourceUrl))) return Response.json({ error: "A working live URL is required before this Rally can enter the marketplace." }, { status: 409 });
  if (body.action === "publish" && !canPublishListing({name:app.name,problem:app.problem,outcome:app.outcome,proof:app.proof,sourceUrl:app.sourceUrl??""})) return Response.json({ error: "Strengthen the outcome and maker story before publishing." }, { status: 409 });
  if(body.action==="publish" && app.accessModel==="paid")return Response.json({error:"Paid selling is not open yet."},{status:409});
  const stage = body.action === "publish" ? "published" : "submitted";
  await db.update(creatorApps).set({ stage, updatedAt: new Date() }).where(and(eq(creatorApps.id, app.id),eq(creatorApps.creatorUserId,user.userId)));
  return Response.json({ ok: true, stage });
}

export async function DELETE(request: Request) {
  const user = await getChatGPTUser();
  if (!user) return Response.json({ error: "Sign in required", signIn: chatGPTSignInPath("/build") }, { status: 401 });
  const body = await request.json() as { id?: string };
  if (!body.id) return Response.json({ error: "Choose a Rally to delete" }, { status: 400 });
  const db = getDb();
  const [app] = await db.select().from(creatorApps).where(and(eq(creatorApps.id, body.id), eq(creatorApps.creatorUserId, user.userId))).limit(1);
  if (!app) return Response.json({ error: "Rally not found" }, { status: 404 });
  if (app.stage === "published") return Response.json({ error: "Remove this Rally from the marketplace before deleting it." }, { status: 409 });
  await db.delete(creatorApps).where(and(eq(creatorApps.id, body.id), eq(creatorApps.creatorUserId, user.userId)));
  return Response.json({ ok: true });
}
