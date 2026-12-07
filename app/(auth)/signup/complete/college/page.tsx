import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { DEMO_EMAIL, DEMO_PREFILL } from "@/lib/demo";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { CollegeBlockPicker } from "./college-block-picker";

/**
 * Signup completion — step 2 of 2 (college and block). Same guardrails as
 * the step-1 page: middleware sends uncompleted profiles here, and the demo
 * account (judges) arrives preselected on KTDI / Mawar. Step-1 personal info
 * was already saved to the profile by /api/profile/step1 — read it back
 * here instead of relying on sessionStorage.
 */
export default async function CollegeStepPage() {
  const { user, profile } = await getSession();

  if (!user) redirect("/login?error=missing_code");
  if (profile?.profile_completed) redirect("/");

  // Step-1 fields must exist — step 1 saves them before redirecting here.
  // If they're somehow missing (e.g. user landed directly), send them back.
  if (!profile?.full_name || !profile?.student_year || !profile?.faculty) {
    redirect("/signup/complete");
  }

  const isDemo = user.email === DEMO_EMAIL;

  const logosDir = join(process.cwd(), "public", "colleges");
  const logos = COLLEGE_IDS.filter((id) =>
    existsSync(join(logosDir, `${id}.webp`)),
  );

  return (
    <CollegeBlockPicker
      availableLogos={logos}
      step1={{
        full_name: profile.full_name,
        phone: profile.phone ?? null,
        student_year: profile.student_year,
        faculty: profile.faculty,
      }}
      prefill={
        isDemo
          ? { college: DEMO_PREFILL.college, block: DEMO_PREFILL.block }
          : undefined
      }
    />
  );
}

const COLLEGE_IDS = [
  "kc",
  "k14",
  "kpz",
  "ktdi",
  "upms",
  "kosass",
  "k12",
  "ktag",
  "k10",
  "kmb",
];
