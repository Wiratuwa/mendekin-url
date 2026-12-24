// Google Safe Browsing Lookup API (non-commercial use). Fails open so an outage never blocks normal users.
export async function isUnsafe(url, key) {
  if (!key) return false;
  try {
    const res = await fetch("https://safebrowsing.googleapis.com/v4/threatMatches:find", {
      method: "POST",
      headers: { "content-type": "application/json", "x-goog-api-key": key },
      body: JSON.stringify({
        client: { clientId: "mendekin", clientVersion: "1" },
        threatInfo: {
          threatTypes: ["MALWARE", "SOCIAL_ENGINEERING", "UNWANTED_SOFTWARE", "POTENTIALLY_HARMFUL_APPLICATION"],
          platformTypes: ["ANY_PLATFORM"],
          threatEntryTypes: ["URL"],
          threatEntries: [{ url }],
        },
      }),
      signal: AbortSignal.timeout(3000),
    });
    if (!res.ok) throw new Error(`status ${res.status}`);
    return Boolean((await res.json()).matches?.length);
  } catch (error) {
    console.warn(JSON.stringify({ event: "safe_browsing_failed", reason: error.message }));
    return false;
  }
}
