import { NeedsConfigurationError } from "./llm";

export interface ComfyHealthStatus {
  configured: boolean;
  reachable: boolean;
  baseUrl?: string;
  note: string;
}

/**
 * Self-hosted ComfyUI endpoint adapter (optional GPU backend).
 * NOTE: Render free hosting does NOT provide a GPU. Point COMFYUI_BASE_URL
 * to your own local/cloud ComfyUI instance to enable GPU image/video workflows.
 */
export async function checkComfyUI(): Promise<ComfyHealthStatus> {
  const baseUrl = process.env.COMFYUI_BASE_URL?.trim().replace(/\/+$/, "");
  if (!baseUrl) {
    return {
      configured: false,
      reachable: false,
      note: "COMFYUI_BASE_URL is not set. Render free hosting has no GPU; use the CPU 2D Scripted Engine or connect your own ComfyUI GPU server.",
    };
  }
  try {
    const res = await fetch(`${baseUrl}/system_stats`, { signal: AbortSignal.timeout(4000) });
    return {
      configured: true,
      reachable: res.ok,
      baseUrl,
      note: res.ok
        ? "ComfyUI GPU server reachable."
        : `ComfyUI responded with HTTP ${res.status}.`,
    };
  } catch (err) {
    return {
      configured: true,
      reachable: false,
      baseUrl,
      note: `Could not reach ComfyUI at ${baseUrl}: ${err instanceof Error ? err.message : "network error"}.`,
    };
  }
}

export async function queueComfyWorkflow(workflow: Record<string, unknown>): Promise<{ promptId: string }> {
  const baseUrl = process.env.COMFYUI_BASE_URL?.trim().replace(/\/+$/, "");
  if (!baseUrl) {
    throw new NeedsConfigurationError(
      "Self-Hosted ComfyUI (GPU)",
      ["COMFYUI_BASE_URL"],
      "ComfyUI requires your own GPU server. Set COMFYUI_BASE_URL in .env.local (Render free hosting does not include a GPU)."
    );
  }
  const res = await fetch(`${baseUrl}/prompt`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ prompt: workflow }),
  });
  if (!res.ok) {
    const txt = await res.text().catch(() => "");
    throw new Error(`ComfyUI returned HTTP ${res.status}: ${txt.slice(0, 200)}`);
  }
  const data = await res.json();
  if (!data?.prompt_id) throw new Error("ComfyUI did not return a prompt_id.");
  return { promptId: String(data.prompt_id) };
}
