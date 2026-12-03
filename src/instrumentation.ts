// Runs once when the server starts, so a missing secret stops startup.
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const { getJwtSecret } = await import("@/lib/auth/secret");
  getJwtSecret();
}
