import { renderOutcomePdf, validatePdfDocument } from '../../outcome-pdf.ts';
import { findConcept } from '../../catalog.ts';
import { findOriginal } from '../../originals.ts';
import { paidOutcomeFromInput } from '../../paid-outcome.ts';

type Access = { signedIn: boolean; unlocked: boolean };
type CheckAccess = (slug: string) => Promise<Access>;

async function checkPurchase(slug: string): Promise<Access> {
  const { purchasedRallyAccess } = await import('../../pdf-access.ts');
  return purchasedRallyAccess(slug);
}

// Kept injectable so the actual route can be exercised with known purchase
// states without loading Clerk and D1 into Node's test runner.
export function createOutcomePdfPost(checkAccess: CheckAccess = checkPurchase) {
  return async function POST(request: Request) {
    return handlePost(request, checkAccess);
  };
}

export const POST = createOutcomePdfPost();

async function handlePost(request: Request, checkAccess: CheckAccess) {
  const length = Number(request.headers.get('content-length') || 0);
  if (length > 60000) return Response.json({ error: 'This plan is too large for a PDF.' }, { status: 413 });
  let bodyValue: unknown;
  try {
    const reader = request.body?.getReader();
    if (!reader) throw new Error('empty');
    const chunks: Uint8Array[] = [];
    let bytes = 0;
    while (true) {
      const part = await reader.read();
      if (part.done) break;
      bytes += part.value.byteLength;
      if (bytes > 60000) { await reader.cancel(); return Response.json({ error: 'This plan is too large for a PDF.' }, { status: 413 }); }
      chunks.push(part.value);
    }
    const body = new Uint8Array(bytes);
    let offset = 0;
    for (const chunk of chunks) { body.set(chunk, offset); offset += chunk.byteLength; }
    bodyValue = JSON.parse(new TextDecoder().decode(body));
  } catch { return Response.json({ error: 'The plan could not be read.' }, { status: 400 }); }
  const body = bodyValue && typeof bodyValue === 'object' ? bodyValue as Record<string, unknown> : {};
  const slug = body.rallySlug;
  let doc = body.doc;
  if (typeof slug !== 'string' || !slug) return Response.json({ error: 'Choose a Rally for this PDF.' }, { status: 422 });
  // Direct downloads use the workspace IDs, while ShareOutcome uses the public listing IDs.
  const isFreeOriginal = slug === 'bachelorette' || slug === 'garden' || Boolean(findOriginal(slug));
  if (!isFreeOriginal) {
    const concept = findConcept(slug);
    if (!concept) return Response.json({ error: 'Rally not found.' }, { status: 404 });
    if (concept.priceCents && concept.priceCents > 0) {
      try {
        const access = await checkAccess(slug);
        if (!access.signedIn) return Response.json({ error: 'Sign in to download this Rally.' }, { status: 401 });
        if (!access.unlocked) return Response.json({ error: 'Purchase this Rally to download its PDF.' }, { status: 403 });
      } catch {
        return Response.json({ error: 'We could not check your Rally access. Please try again.' }, { status: 503 });
      }
      doc = paidOutcomeFromInput(slug, body.input);
    }
  }
  if (!validatePdfDocument(doc)) return Response.json({ error: 'This plan cannot be made into a PDF yet.' }, { status: 422 });
  try {
    const bytes = await renderOutcomePdf(doc);
    return new Response(bytes.slice().buffer, { headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': 'attachment; filename="pep-rally-plan.pdf"',
      'Cache-Control': 'private, no-store',
      'X-Content-Type-Options': 'nosniff',
    } });
  } catch {
    return Response.json({ error: 'The PDF could not be created. Your plan is still on this page.' }, { status: 500 });
  }
}
