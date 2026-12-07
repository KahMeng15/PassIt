import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { DEMO_EMAIL, DEMO_PREFILL } from "@/lib/demo";
import { CompleteSignupForm } from "./complete-signup-form";

/**
 * Signup completion form — shown after first sign-in (middleware redirects
 * anyone whose profile isn't completed here). With email OTP there's no
 * verified email to prefill; the name starts empty and the email comes from
 * the verified OTP address.
 *
 * The demo account (judges) gets its fields prefilled; the form stays fully
 * editable and submits for real.
 */
export default async function CompleteSignupPage() {
  const { user, profile } = await getSession();

  if (!user) redirect("/login?error=missing_code");
  if (profile?.profile_completed) redirect("/");

  const isDemo = user.email === DEMO_EMAIL;

  return (
    <CompleteSignupForm
      email={user.email ?? ""}
      avatarUrl={null}
      prefill={isDemo ? DEMO_PREFILL : undefined}
    />
  );
}
