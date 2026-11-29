// Cloud save for the Credit Tracker. Data is stored in Netlify Blobs,
// keyed by a SHA-256 hash of the member's sync code (the code itself is never stored).
import { getStore } from "@netlify/blobs";
import { createHash, randomBytes } from "node:crypto";
import { handleSync } from "./sync-core.mjs";

const json = (status, obj) => new Response(JSON.stringify(obj), {
  status,
  headers: { "content-type": "application/json", "cache-control": "no-store" }
});

export default async (req) => {
  if (req.method !== "POST") return json(405, { error: "method_not_allowed" });
  let body;
  try { body = await req.json(); } catch { return json(400, { error: "bad_json" }); }

  const blobs = getStore({ name: "credit-tracker-sync", consistency: "strong" });
  const store = {
    get: (key) => blobs.get(key, { type: "json" }),
    set: (key, value) => blobs.setJSON(key, value)
  };
  const hash = async (s) => createHash("sha256").update("ct-sync:" + s).digest("hex");

  try {
    const [status, out] = await handleSync(body, { store, hash, randomBytes });
    return json(status, out);
  } catch (e) {
    console.error("sync error", e);
    return json(500, { error: "server_error" });
  }
};

export const config = { path: "/api/sync" };
