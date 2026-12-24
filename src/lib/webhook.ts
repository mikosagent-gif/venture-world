function allowedWebhook(url: string): boolean {
  try {
    const parsed = new URL(url);
    if (parsed.protocol === "https:") return true;
    if (parsed.protocol === "http:" && (parsed.hostname === "127.0.0.1" || parsed.hostname === "localhost")) return true;
    return false;
  } catch {
    return false;
  }
}

export async function notifyMikos(payload: unknown): Promise<"sent" | "skipped" | "failed"> {
  const url = process.env.MIKOS_WEBHOOK_URL?.trim() ?? "";
  const key = process.env.MIKOS_WEBHOOK_KEY?.trim() ?? "";
  if (!url || !key || !allowedWebhook(url)) return "skipped";
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const response = await fetch(url, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${key}`,
        "x-automation-key": key,
      },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });
    return response.ok ? "sent" : "failed";
  } catch {
    return "failed";
  } finally {
    clearTimeout(timer);
  }
}
