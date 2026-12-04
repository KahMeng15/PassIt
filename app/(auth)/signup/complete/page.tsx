import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { CompleteSignupForm } from "./complete-signup-form";

/**
 * Signup completion form — shown after first sign-in (middleware redirects
 * anyone whose profile isn't completed here). With email OTP there's no
 * Google profile to prefill; the name starts empty and the email comes from
 * the verified OTP address.
 */
export default async function CompleteSignupPage() {
  const { user, profile } = await getSession();

  if (!user) redirect("/login?error=missing_code");
  if (profile?.profile_completed) redirect("/");

  return (
    <CompleteSignupForm email={user.email ?? ""} avatarUrl={null} />
  );
}
