/**
 * Demo account for hackathon judges. Lives only server-side — the password
 * and service-role access must never reach the client bundle.
 */
export const DEMO_EMAIL = "demo@upm.edu.my";
export const DEMO_PASSWORD = "passit-demo-2026";

/** Prefill values judges see on the signup completion form. */
export const DEMO_PREFILL = {
  full_name: "Demo Student",
  phone: "0123456789",
  student_year: "Year 2",
  faculty: "Faculty of Computer Science & Information Technology",
  college: "Tun Dr Ismail College (KTDI)",
  block: "Mawar",
} as const;
