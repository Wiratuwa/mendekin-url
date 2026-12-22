// Proxies the repo's star count so visitors' browsers never call GitHub. Cached at the CDN for an hour.
export default async () => {
  const res = await fetch("https://api.github.com/repos/Wiratuwa/mendekin-url", {
    headers: { accept: "application/vnd.github+json", "user-agent": "mendekin" },
  }).catch(() => null);
  if (!res?.ok) return new Response(null, { status: 502 });
  const { stargazers_count: stars } = await res.json();
  return Response.json({ stars }, { headers: { "netlify-cdn-cache-control": "public, s-maxage=3600" } });
};

export const config = { path: "/api/stars" };
