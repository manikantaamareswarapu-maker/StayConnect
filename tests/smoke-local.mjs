import { pathToFileURL } from "node:url";

export const routes = [
  ["/", /Your new home\./i],
  ["/account", /Your StayConnect account/i],
  ["/student", /Find your place in France\./i],
  ["/agent", /Agent dashboard/i],
  ["/admin", /Admin dashboard/i],
  ["/notifications", /Notifications/i],
  ["/reset-password", /Reset your password/i],
  ["/help", /Safety (?:&amp;|&) pilot information/i],
];

// A local-only, unauthenticated route smoke test. Never sends credentials,
// modifies data, or proves that a dashboard's authenticated workflows work.
export async function checkRoutes(base = "http://localhost:3000", request = fetch) {
  const url = new URL(base);
  if (!["http:", "https:"].includes(url.protocol) ||
      !["localhost", "127.0.0.1", "[::1]"].includes(url.hostname) ||
      url.username || url.password || url.pathname !== "/" || url.search || url.hash) {
    throw new Error("Provide a local server origin such as http://localhost:3000.");
  }
  const results = [];
  for (const [path, expected] of routes) {
    try {
      const response = await request(new URL(path, url), {
        redirect: "manual", signal: AbortSignal.timeout(15000),
        headers: { Accept: "text/html" },
      });
      const html = await response.text();
      const ok = response.status === 200 &&
        (response.headers.get("content-type") || "").includes("text/html") &&
        expected.test(html) &&
        !/<title>\s*404\b/i.test(html);
      results.push({ path, ok, detail: ok ? "HTTP 200 and expected content" :
        `HTTP ${response.status}; unexpected page or content` });
    } catch (error) {
      results.push({ path, ok: false, detail: error instanceof Error ? error.message : "Request failed" });
    }
  }
  return results;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const results = await checkRoutes(process.argv[2]);
    for (const { path, ok, detail } of results) {
      console.log(`${ok ? "PASS" : "FAIL"} ${path} — ${detail}`);
    }
    const passed = results.filter(result => result.ok).length;
    console.log(`\n${passed}/${results.length} local routes passed. Authenticated browser tests are still required.`);
    if (passed !== results.length) process.exitCode = 1;
  } catch (error) {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  }
}
