import fs from "fs";
import path from "path";
import type { StudioDatabase } from "@/types/studio";

const BUCKET = process.env.SUPABASE_ASSETS_BUCKET || "pixel-paradise-assets";
const STATE_KEY = "studio_db_v1";

function getCreds(): { url: string; serviceKey: string } | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim().replace(/\/+$/, "");
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!url || !serviceKey) return null;
  return { url, serviceKey };
}

export function isCloudPersistenceEnabled(): boolean {
  return Boolean(getCreds());
}

function authHeaders(serviceKey: string, extra?: Record<string, string>): Record<string, string> {
  return {
    apikey: serviceKey,
    Authorization: `Bearer ${serviceKey}`,
    ...(extra || {}),
  };
}

let syncTimer: NodeJS.Timeout | null = null;
let pendingDb: StudioDatabase | null = null;
let hydrated = false;

/**
 * Schedules a debounced background snapshot upload of StudioDatabase to Supabase Postgres.
 * Keeps `writeDb()` 100% synchronous and safe across all API routes.
 */
export function scheduleCloudStoreSync(db: StudioDatabase): void {
  const creds = getCreds();
  if (!creds) return;
  pendingDb = db;
  if (syncTimer) return;
  syncTimer = setTimeout(() => {
    const snapshot = pendingDb;
    pendingDb = null;
    syncTimer = null;
    if (!snapshot) return;
    void pushStoreSnapshotToCloud(snapshot);
  }, 400);
  if (typeof syncTimer.unref === "function") syncTimer.unref();
}

export async function pushStoreSnapshotToCloud(db: StudioDatabase): Promise<boolean> {
  const creds = getCreds();
  if (!creds) return false;
  try {
    const res = await fetch(`${creds.url}/rest/v1/studio_state?on_conflict=key`, {
      method: "POST",
      headers: authHeaders(creds.serviceKey, {
        "Content-Type": "application/json",
        Prefer: "resolution=merge-duplicates,return=minimal",
      }),
      body: JSON.stringify([
        {
          key: STATE_KEY,
          data: db,
          updated_at: new Date().toISOString(),
        },
      ]),
      signal: AbortSignal.timeout(10000),
    });
    if (!res.ok) {
      const txt = await res.text().catch(() => "");
      console.warn(`[cloud-sync] store push HTTP ${res.status}: ${txt.slice(0, 160)}`);
      return false;
    }
    return true;
  } catch (err) {
    console.warn(`[cloud-sync] store push error: ${err instanceof Error ? err.message : "unknown"}`);
    return false;
  }
}

/**
 * Restores data/store.json from Supabase Postgres once on cold server boot
 * (so Render free-tier restarts and redeploys keep every project and worker link).
 */
export async function hydrateStoreFromCloudOnce(storePath: string): Promise<boolean> {
  if (hydrated) return false;
  hydrated = true;
  const creds = getCreds();
  if (!creds) return false;
  try {
    const res = await fetch(
      `${creds.url}/rest/v1/studio_state?key=eq.${encodeURIComponent(STATE_KEY)}&select=data&limit=1`,
      {
        headers: authHeaders(creds.serviceKey),
        signal: AbortSignal.timeout(10000),
        cache: "no-store",
      }
    );
    if (!res.ok) {
      const txt = await res.text().catch(() => "");
      console.warn(`[cloud-sync] hydrate HTTP ${res.status}: ${txt.slice(0, 160)}`);
      return false;
    }
    const rows = (await res.json()) as Array<{ data?: StudioDatabase }>;
    const cloudDb = rows?.[0]?.data;
    if (!cloudDb || !Array.isArray(cloudDb.projects)) return false;

    const dir = path.dirname(storePath);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    const tmp = `${storePath}.hydrate.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(cloudDb, null, 2), "utf8");
    fs.renameSync(tmp, storePath);
    console.log(`[cloud-sync] restored ${cloudDb.projects.length} projects from Supabase`);
    return true;
  } catch (err) {
    console.warn(`[cloud-sync] hydrate error: ${err instanceof Error ? err.message : "unknown"}`);
    return false;
  }
}

export async function uploadCloudAsset(
  relativePath: string,
  buffer: Buffer,
  contentType: string
): Promise<boolean> {
  const creds = getCreds();
  if (!creds) return false;
  const cleanRel = relativePath.replace(/^\/+/, "").replace(/\.\./g, "");
  try {
    const res = await fetch(
      `${creds.url}/storage/v1/object/${encodeURIComponent(BUCKET)}/server/${cleanRel}`,
      {
        method: "POST",
        headers: authHeaders(creds.serviceKey, {
          "Content-Type": contentType || "application/octet-stream",
          "x-upsert": "true",
        }),
        body: new Uint8Array(buffer),
        signal: AbortSignal.timeout(45000),
      }
    );
    if (!res.ok) {
      const txt = await res.text().catch(() => "");
      console.warn(`[cloud-sync] asset upload HTTP ${res.status}: ${txt.slice(0, 140)}`);
      return false;
    }
    return true;
  } catch (err) {
    console.warn(`[cloud-sync] asset upload error: ${err instanceof Error ? err.message : "unknown"}`);
    return false;
  }
}

export async function downloadCloudAsset(relativePath: string): Promise<Buffer | null> {
  const creds = getCreds();
  if (!creds) return null;
  const cleanRel = relativePath.replace(/^\/+/, "").replace(/\.\./g, "");
  try {
    const res = await fetch(
      `${creds.url}/storage/v1/object/${encodeURIComponent(BUCKET)}/server/${cleanRel}`,
      {
        headers: authHeaders(creds.serviceKey),
        signal: AbortSignal.timeout(30000),
        cache: "no-store",
      }
    );
    if (!res.ok) return null;
    const ab = await res.arrayBuffer();
    return Buffer.from(ab);
  } catch {
    return null;
  }
}
