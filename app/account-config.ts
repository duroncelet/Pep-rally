/** Without both Clerk settings, keep public tools available but fail closed for accounts. */
export function accountAuthConfigured() {
  return Boolean(process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY?.trim() && process.env.CLERK_SECRET_KEY?.trim());
}
