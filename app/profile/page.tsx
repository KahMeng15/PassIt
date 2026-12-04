import { getSession } from "@/lib/auth";
import { EditProfileForm } from "./edit-profile-form";

/**
 * Profile page — shows and lets the user edit everything collected at
 * signup (name, phone, year, faculty, college, block). Email is read-only.
 */
export default async function ProfilePage() {
  const { profile } = await getSession();

  return (
    <div style={{ maxWidth: 480, margin: "0 auto" }}>
      <h1>Profile</h1>
      {profile ? (
        <EditProfileForm
          profile={{
            email: profile.email,
            full_name: profile.full_name,
            phone: profile.phone,
            student_year: profile.student_year,
            faculty: profile.faculty,
            college: profile.college,
            block: profile.block,
          }}
        />
      ) : (
        <p className="error-text">Not signed in.</p>
      )}
    </div>
  );
}
