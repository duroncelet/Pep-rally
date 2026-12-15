import { eq } from "drizzle-orm";
import { getChatGPTUser, chatGPTSignInPath } from "../../chatgpt-auth";
import { getDb } from "../../../db";
import { partyPlans } from "../../../db/schema";
import { createPartyPlanPut } from "../../rally/bachelorette/party-plan-save";

export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getChatGPTUser();
  if (!user) return Response.json({ error:"Sign in required", signIn:chatGPTSignInPath("/rally/bachelorette") }, {status:401});
  const [plan] = await getDb().select().from(partyPlans).where(eq(partyPlans.ownerUserId, user.userId)).limit(1);
  return Response.json({ ownerId:user.userId, updatedAt:plan?.updatedAt, plan: plan ? JSON.parse(plan.data) : null });
}

export const PUT = createPartyPlanPut({
  ownerId: async () => (await getChatGPTUser())?.userId ?? null,
  signInPath: () => chatGPTSignInPath("/rally/bachelorette"),
  async writePlan(ownerId, data) {
    const db = getDb();
    const now = new Date();
    const [existing] = await db.select({ id: partyPlans.id }).from(partyPlans).where(eq(partyPlans.ownerUserId, ownerId)).limit(1);
    if (existing) await db.update(partyPlans).set({ data: JSON.stringify(data), updatedAt: now }).where(eq(partyPlans.id, existing.id));
    else await db.insert(partyPlans).values({ id: crypto.randomUUID(), ownerUserId: ownerId, data: JSON.stringify(data), updatedAt: now });
  },
});
