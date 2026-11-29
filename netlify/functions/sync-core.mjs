// Core cloud-save logic, kept separate from Netlify so it can be tested with a fake store.

export const MAX_BYTES = 512 * 1024; // 512 KB per tracker is far more than any real season needs
const ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"; // no 0/O, 1/I/L to avoid typos

export function generateCode(randomBytes) {
  const bytes = randomBytes(12);
  let s = "";
  for (let i = 0; i < 12; i++) s += ALPHABET[bytes[i] % ALPHABET.length];
  return `KOP-${s.slice(0, 4)}-${s.slice(4, 8)}-${s.slice(8, 12)}`;
}

export function normaliseCode(code) {
  let c = String(code || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
  if (c.length === 15 && c.startsWith("KOP")) c = c.slice(3);
  if (c.length !== 12) return null;
  for (const ch of c) if (!ALPHABET.includes(ch)) return null;
  return c;
}

function looksLikeTracker(data) {
  return data && typeof data === "object" && !Array.isArray(data)
    && Array.isArray(data.matches) && Array.isArray(data.accounts);
}

// store: { get(key) -> obj|null, set(key, obj) }, hash: async str -> hex
export async function handleSync(body, { store, hash, randomBytes, now = () => new Date().toISOString() }) {
  const action = body && body.action;

  if (action === "create") {
    if (!looksLikeTracker(body.data)) return [400, { error: "bad_data" }];
    if (JSON.stringify(body.data).length > MAX_BYTES) return [413, { error: "too_large" }];
    for (let attempt = 0; attempt < 5; attempt++) {
      const code = generateCode(randomBytes);
      const key = await hash(normaliseCode(code));
      if (await store.get(key)) continue;
      const rec = { rev: 1, updatedAt: now(), createdAt: now(), data: body.data };
      await store.set(key, rec);
      return [200, { code, rev: rec.rev, updatedAt: rec.updatedAt }];
    }
    return [500, { error: "code_collision" }];
  }

  const norm = normaliseCode(body && body.code);
  if (!norm) return [400, { error: "bad_code" }];
  const key = await hash(norm);

  if (action === "get") {
    const rec = await store.get(key);
    if (!rec) return [404, { error: "not_found" }];
    return [200, { rev: rec.rev, updatedAt: rec.updatedAt, data: rec.data }];
  }

  if (action === "put") {
    if (!looksLikeTracker(body.data)) return [400, { error: "bad_data" }];
    if (JSON.stringify(body.data).length > MAX_BYTES) return [413, { error: "too_large" }];
    const rec = await store.get(key);
    const baseRev = Number(body.baseRev) || 0;
    if (rec && !body.force && baseRev !== rec.rev) {
      // Changed on another device since this one last synced
      return [409, { error: "conflict", rev: rec.rev, updatedAt: rec.updatedAt, data: rec.data }];
    }
    const next = {
      rev: (rec ? rec.rev : 0) + 1,
      updatedAt: now(),
      createdAt: rec ? rec.createdAt : now(),
      data: body.data
    };
    await store.set(key, next);
    return [200, { rev: next.rev, updatedAt: next.updatedAt }];
  }

  return [400, { error: "bad_action" }];
}
