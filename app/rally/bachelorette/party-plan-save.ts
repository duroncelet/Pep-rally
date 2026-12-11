type PartyPlanSave = {
  ownerId: () => Promise<string | null>;
  signInPath: () => string;
  writePlan: (ownerId: string, plan: Record<string, unknown>) => Promise<void>;
};

export function createPartyPlanPut({ ownerId, signInPath, writePlan }: PartyPlanSave) {
  return async function PUT(request: Request) {
    if (request.headers.get("origin") !== new URL(request.url).origin) {
      return Response.json({ error: "Open Pep Rally to save your weekend." }, { status: 403 });
    }
    const owner = await ownerId();
    if (!owner) return Response.json({ error: "Sign in required", signIn: signInPath() }, { status: 401 });
    const raw = await request.text();
    if (raw.length > 250000) return Response.json({ error: "Download a copy: this plan is too large to save." }, { status: 413 });

    let data: Record<string, unknown>;
    try { data = JSON.parse(raw); } catch { return Response.json({ error: "Invalid plan." }, { status: 400 }); }
    if (!data || typeof data !== "object" || typeof data.version !== "number" || ![2, 3, 4, 5, 6, 7].includes(data.version)
      || !["guests", "events", "tasks", "expenses", "packing"].every((field) => Array.isArray(data[field]))) {
      return Response.json({ error: "Check your weekend details." }, { status: 422 });
    }
    await writePlan(owner, data);
    return Response.json({ ok: true });
  };
}
