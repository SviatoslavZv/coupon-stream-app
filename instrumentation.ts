// instrumentation.ts

// Next.js calls register() once when a server starts, before the first request.
// Here it checks the environment variables, so a missing or wrong value shows up
// at once with a clear message, not later as a strange error on some page.

export async function register() {
  // The check uses Node.js modules; the edge runtime does not need it
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { checkEnv } = await import("@/lib/server-env");
    checkEnv();
  }
}
