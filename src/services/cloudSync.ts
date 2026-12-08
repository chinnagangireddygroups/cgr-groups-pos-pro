const DEFAULT_CLOUD_SYNC_URL = "https://script.google.com/macros/s/AKfycbyaII3SvnSKnJIJeemKPlr4omJGCM_810aRbKjNRjzpfXwh6HrAVjBBznGkT8FhN80AiA/exec";
const STORAGE_KEY_SYNC_URL = "cgr_cloud_sync_url";

export function getCloudSyncUrl(): string {
  try {
    const saved = localStorage.getItem(STORAGE_KEY_SYNC_URL);
    if (saved && saved.trim().startsWith("https://")) return saved.trim();
  } catch {}
  return DEFAULT_CLOUD_SYNC_URL.startsWith("https://") ? DEFAULT_CLOUD_SYNC_URL : "";
}

export function setCloudSyncUrl(url: string): void {
  try {
    const cleaned = String(url || "").trim();
    if (cleaned) {
      localStorage.setItem(STORAGE_KEY_SYNC_URL, cleaned);
    } else {
      localStorage.removeItem(STORAGE_KEY_SYNC_URL);
    }
  } catch {}
}

export async function pullCloudSnapshot(): Promise<any | null> {
  const endpoint = getCloudSyncUrl();
  if (!endpoint) return null;
  try {
    const sep = endpoint.includes("?") ? "&" : "?";
    const res = await fetch(`${endpoint}${sep}t=${Date.now()}`, {
      method: "GET",
      cache: "no-store",
    });
    if (!res.ok) return null;
    const data = await res.json();
    if (!data || typeof data !== "object") return null;
    if (data.data && typeof data.data === "object") return data.data;
    return data;
  } catch {
    return null;
  }
}

export async function pushCloudSnapshot(snapshot: any, forceReplace = false): Promise<any | null> {
  const endpoint = getCloudSyncUrl();
  if (!endpoint || !snapshot || typeof snapshot !== "object") return null;
  try {
    const res = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify({
        ...snapshot,
        forceReplace,
      }),
    });
    if (!res.ok) return null;
    const result = await res.json();
    if (result && result.ok && result.data) return result.data;
    return snapshot;
  } catch {
    return null;
  }
}