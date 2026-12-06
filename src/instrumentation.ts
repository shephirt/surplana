export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { ensureDatabase } = await import("./lib/db");
    try {
      await ensureDatabase();
    } catch (error) {
      // Do not crash the server: ensureDatabase() is retried on the next request.
      console.error("Database initialization failed at startup; will retry on first request", error);
    }
  }
}
