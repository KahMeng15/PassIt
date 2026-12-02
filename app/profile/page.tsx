import { getSession } from "@/lib/auth";

/**
 * Profile page — stretch goal (Jana).
 * Shows display name, avatar from Google, joined date, and public listings.
 */
export default async function ProfilePage() {
  const { profile } = await getSession();

  return (
    <div style={{ maxWidth: 480, margin: "0 auto", textAlign: "center" }}>
      <h1>Profile</h1>
      {profile ? (
        <>
          <p>{profile.full_name ?? "Anonymous student"}</p>
          <p style={{ color: "var(--muted)" }}>{profile.email}</p>
        </>
      ) : (
        <p className="error-text">Not signed in.</p>
      )}
    </div>
  );
}
