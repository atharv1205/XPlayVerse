import cron from "node-cron";

// Render's free plan stops a service after 15 minutes without visitors, and only calls to its public
// address count. Render sets RENDER_EXTERNAL_URL, so this does nothing anywhere else.
const address = process.env.RENDER_EXTERNAL_URL;

if (address) {
  cron.schedule("*/3 * * * *", async () => {
    try {
      const res = await fetch(`${address}/api/health`, { signal: AbortSignal.timeout(30_000) });
      if (!res.ok) console.error("Keep-awake call answered", res.status);
    } catch (error) {
      console.error("Keep-awake call failed:", error.message);
    }
  });
}
