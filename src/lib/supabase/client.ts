import { createBrowserClient } from "@supabase/ssr";

export function createSupabaseBrowserClient(runtimeUrl?: string, runtimeKey?: string) {
  const url = runtimeUrl || process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = runtimeKey || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return null;
  return createBrowserClient(url, key);
}
