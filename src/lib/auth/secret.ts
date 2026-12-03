const MIN_LENGTH = 32;

// No fallback on purpose: a known default would let anyone forge admin logins.
export function getJwtSecret(): string {
  const secret = process.env.NEXTAUTH_SECRET;
  if (!secret || secret.length < MIN_LENGTH) {
    throw new Error(
      `NEXTAUTH_SECRET must be set to at least ${MIN_LENGTH} characters (try: openssl rand -base64 32)`
    );
  }
  return secret;
}
