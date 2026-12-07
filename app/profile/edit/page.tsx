import { redirect } from "next/navigation";
import Link from "next/link";
import { getSession } from "@/lib/auth";
import { EditProfileForm } from "../edit-profile-form";

/**
 * Profile details (edit) page — opened via "Edit Profile" on the profile
 * page. Shows the editable profile form with Save (posts changes) and
 * Cancel (returns to /profile without saving).
 */
export default async function ProfileEditPage() {
  const { user, profile } = await getSession();
  if (!user) redirect("/login");

  return (
    <div style={{ maxWidth: 640, margin: "0 auto" }}>
      <div className="profile-top-row">
        <Link
          href="/profile"
          className="profile-back"
          aria-label="Back to profile"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M19 12H5" />
            <path d="m12 19-7-7 7-7" />
          </svg>
        </Link>
        <span className="profile-username">Profile details</span>
      </div>

      {profile ? (
        <EditProfileForm
          avatarUrl={profile.avatar_url}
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
