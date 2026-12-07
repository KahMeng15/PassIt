"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import {
  STUDENT_YEARS,
  UPM_FACULTIES,
  UPM_COLLEGES,
  COLLEGE_BLOCKS,
  OFF_CAMPUS,
} from "@/lib/constants";

type Props = {
  avatarUrl: string | null;
  profile: {
    email: string;
    full_name: string | null;
    phone: string | null;
    student_year: string | null;
    faculty: string | null;
    college: string | null;
    block: string | null;
  };
};

const NO_BLOCK = "—"; // placeholder shown when off-campus is selected

/**
 * Profile editor — same fields as the signup completion form, minus the
 * sign-up flow. Email is verified via OTP and read-only. Phone is optional;
 * the college block depends on the chosen college.
 * View-only until "Edit profile" is tapped; in edit mode an avatar picker
 * appears above the name (uploads to the `avatars` storage bucket).
 */
export function EditProfileForm({ avatarUrl, profile }: Props) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [fullName, setFullName] = useState(profile.full_name ?? "");
  const [phone, setPhone] = useState(profile.phone ?? "");
  const [studentYear, setStudentYear] = useState(profile.student_year ?? "");
  const [faculty, setFaculty] = useState(profile.faculty ?? "");
  const [college, setCollege] = useState(profile.college ?? "");
  const [block, setBlock] = useState(profile.block ?? "");
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(avatarUrl);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  // Fields are view-only until the user taps "Edit profile" (or the avatar,
  // which lands here with ?edit=avatar and opens the file picker directly)
  const [editing, setEditing] = useState(searchParams.get("edit") === "avatar");
  const [pickerOpen, setPickerOpen] = useState(
    searchParams.get("edit") === "avatar",
  );

  const blocks = useMemo(
    () => (college ? (COLLEGE_BLOCKS[college] ?? []) : []),
    [college],
  );

  // React to the avatar being clicked while the form is already mounted
  // (?edit=avatar) — initial useState only reads the URL on first mount.
  useEffect(() => {
    if (searchParams.get("edit") === "avatar") {
      setEditing(true);
      setPickerOpen(true);
    }
  }, [searchParams]);

  function handleCollegeChange(value: string) {
    setCollege(value);
    setBlock(""); // reset block when the college changes
  }

  function startEditing() {
    setEditing(true);
    setSaved(false);
  }

  function cancelEditing() {
    // Discard local changes and return to view mode
    setFullName(profile.full_name ?? "");
    setPhone(profile.phone ?? "");
    setStudentYear(profile.student_year ?? "");
    setFaculty(profile.faculty ?? "");
    setCollege(profile.college ?? "");
    setBlock(profile.block ?? "");
    setAvatarFile(null);
    setAvatarPreview(avatarUrl);
    setError(null);
    setEditing(false);
  }

  function handleAvatarChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setError("Please choose an image file for your profile picture.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError("Profile picture must be under 5 MB.");
      return;
    }
    setError(null);
    setAvatarFile(file);
    setAvatarPreview(URL.createObjectURL(file));
  }

  async function uploadAvatar(): Promise<string | null> {
    if (!avatarFile) return null;
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) throw new Error("Not signed in.");

    const path = `${user.id}/avatar-${Date.now()}`;
    const { error: uploadError } = await supabase.storage
      .from("avatars")
      .upload(path, avatarFile, { upsert: true });
    if (uploadError) throw uploadError;

    const {
      data: { publicUrl },
    } = supabase.storage.from("avatars").getPublicUrl(path);
    return publicUrl;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSaved(false);

    if (!fullName.trim()) return setError("Please enter your full name.");
    if (!studentYear)
      return setError("Please select your current student year.");
    if (!faculty) return setError("Please select your faculty.");
    if (!college) return setError("Please select your college.");

    setSaving(true);

    let avatarPath: string | null = null;
    if (avatarFile) {
      try {
        avatarPath = await uploadAvatar();
      } catch (err) {
        const message =
          err instanceof Error ? err.message : "avatar upload failed";
        setError(`Could not upload your profile picture: ${message}`);
        setSaving(false);
        return;
      }
    }

    const res = await fetch("/api/profile/complete", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        full_name: fullName.trim(),
        phone: phone.trim() || null,
        student_year: studentYear,
        faculty,
        college,
        block: college === OFF_CAMPUS ? null : block || null,
        avatar_url: avatarPath,
      }),
    });

    if (!res.ok) {
      const body = await res.json().catch(() => null);
      setError(body?.error ?? "Could not save your profile. Please try again.");
      setSaving(false);
      return;
    }

    setSaving(false);
    setSaved(true);
    setEditing(false); // back to the view-only state with the Edit profile button
    router.refresh();
  }

  return (
    <form onSubmit={handleSubmit}>
      {/* Avatar picker — rendered only in edit mode */}
      {editing && (
        <div className="avatar-edit-block">
          {avatarPreview ? (
            <img
              className="avatar-edit-photo"
              src={avatarPreview}
              alt="Profile picture"
            />
          ) : (
            <span className="avatar-edit-photo" />
          )}
          <label className="avatar-edit-button">
            Change picture
            <input
              type="file"
              accept="image/*"
              ref={pickerOpen ? (el) => el?.click() : undefined}
              onClick={() => setPickerOpen(false)}
              onChange={handleAvatarChange}
              hidden
            />
          </label>
          {avatarFile && (
            <button
              type="button"
              className="avatar-edit-remove"
              onClick={() => {
                setAvatarFile(null);
                setAvatarPreview(avatarUrl);
              }}
            >
              Remove new picture
            </button>
          )}
        </div>
      )}

      <label className="field">
        <span>Full name</span>
        <input
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          required
          disabled={!editing}
        />
      </label>

      <label className="field">
        <span>UPM email (verified via sign-in code)</span>
        <input value={profile.email} readOnly disabled />
      </label>

      <label className="field">
        <span>Mobile number (optional)</span>
        <input
          type="tel"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          placeholder="e.g. 0123456789"
          disabled={!editing}
        />
      </label>

      <label className="field">
        <span>Current student year</span>
        <select
          value={studentYear}
          onChange={(e) => setStudentYear(e.target.value)}
          required
          disabled={!editing}
        >
          <option value="" disabled>
            Select year
          </option>
          {STUDENT_YEARS.map((y) => (
            <option key={y} value={y}>
              {y}
            </option>
          ))}
        </select>
      </label>

      <label className="field">
        <span>Faculty</span>
        <select
          value={faculty}
          onChange={(e) => setFaculty(e.target.value)}
          required
          disabled={!editing}
        >
          <option value="" disabled>
            Select faculty
          </option>
          {UPM_FACULTIES.map((f) => (
            <option key={f} value={f}>
              {f}
            </option>
          ))}
        </select>
      </label>

      <label className="field">
        <span>College</span>
        <select
          value={college}
          onChange={(e) => handleCollegeChange(e.target.value)}
          required
          disabled={!editing}
        >
          <option value="" disabled>
            Select college
          </option>
          {UPM_COLLEGES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </label>

      <label className="field">
        <span>Block {college === OFF_CAMPUS ? "(not applicable)" : ""}</span>
        <select
          value={block}
          onChange={(e) => setBlock(e.target.value)}
          disabled={!editing || !college || college === OFF_CAMPUS}
          required={!!college && college !== OFF_CAMPUS}
        >
          <option value="" disabled>
            {college === OFF_CAMPUS
              ? NO_BLOCK
              : college
                ? "Select block"
                : "Select a college first"}
          </option>
          {blocks.map((b) => (
            <option key={b} value={b}>
              {b}
            </option>
          ))}
        </select>
      </label>

      {error && <p className="error-text">{error}</p>}
      {saved && !error && <p style={{ color: "var(--brand)" }}>Saved ✓</p>}

      {editing ? (
        <div style={{ display: "flex", gap: "0.75rem" }}>
          <button className="button" type="submit" disabled={saving}>
            {saving ? "Saving…" : "Save changes"}
          </button>
          <button
            className="button secondary"
            type="button"
            onClick={cancelEditing}
            disabled={saving}
          >
            Cancel
          </button>
        </div>
      ) : (
        <button
          className="button secondary"
          type="button"
          onClick={startEditing}
        >
          Edit profile
        </button>
      )}
    </form>
  );
}
