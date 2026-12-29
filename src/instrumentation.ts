export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const path = await import("path");
    const os = await import("os");
    const { hydrateStoreFromCloudOnce } = await import("./lib/supabase/persistence");
    const dataDir = process.env.VERCEL
      ? path.join(os.tmpdir(), "pixel-paradise-data")
      : path.join(process.cwd(), "data");
    await hydrateStoreFromCloudOnce(path.join(dataDir, "store.json"));
  }
}
