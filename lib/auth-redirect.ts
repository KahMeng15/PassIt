/**
 * Post-auth redirect plumbing: remembering where a signed-out visitor came
 * from (e.g. a listing detail page whose "contact" button requires auth) so
 * the app can return them there once login/signup finishes.
 *
 * Flow: login form reads ?next= → stores it in sessionStorage
 * (SIGNUP_NEXT_KEY) → college picker (signup step 2) reads and redirects to
 * it after the profile is saved. Login itself goes via /colleges because
 * middleware forces incomplete profiles through signup anyway.
 */

/** sessionStorage key holding the post-auth destination path. */
export const SIGNUP_NEXT_KEY = "passit-post-auth-next";

/**
 * Only allow same-app relative paths — blocks open redirects like
 * "https://evil.com" or "//evil.com". Returns "/" when the value isn't a
 * safe in-app path.
 */
export function safeNextPath(value: string | null | undefined): string | null {
  if (!value) return null;
  if (!value.startsWith("/") || value.startsWith("//")) return null;
  if (value.includes("\n") || value.includes("\r")) return null;
  return value;
}
