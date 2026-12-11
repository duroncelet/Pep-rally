import { and, eq, like } from 'drizzle-orm';
import { getChatGPTUser } from './chatgpt-auth';
import { getDb } from '../db';
import { purchases } from '../db/schema';

export async function purchasedRallyAccess(slug: string) {
  const user = await getChatGPTUser();
  if (!user) return { signedIn: false, unlocked: false };
  const [purchase] = await getDb().select({ id: purchases.id }).from(purchases).where(and(
    eq(purchases.buyerUserId, user.userId),
    eq(purchases.toolSlug, `catalog:${slug}`),
    eq(purchases.status, 'paid_and_unlocked'),
    like(purchases.stripeSessionId, process.env.PEP_RALLY_COMMERCE_MODE === 'test' ? 'cs_test_%' : 'cs_live_%'),
  )).limit(1);
  return { signedIn: true, unlocked: Boolean(purchase) };
}
