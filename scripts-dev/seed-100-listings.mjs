// Seed 100 listings across 10 fake users + placeholder images into the HOSTED
// Supabase project (uses SUPABASE_SERVICE_ROLE_KEY from .env.local).
// Run: node scripts-dev/seed-100-listings.mjs
// Idempotent-ish: skips users/listings it already created (by email / title prefix "[seed]").

import { createClient } from "@supabase/supabase-js";
import { readFileSync } from "node:fs";

// ---- read env ----
const env = Object.fromEntries(
  readFileSync(new URL("../.env.local", import.meta.url), "utf8")
    .split("\n")
    .filter((l) => l.includes("=") && !l.trim().startsWith("#"))
    .map((l) => [l.slice(0, l.indexOf("=")).trim(), l.slice(l.indexOf("=") + 1).trim()])
);

const URL_ = env.NEXT_PUBLIC_SUPABASE_URL;
const KEY = env.SUPABASE_SERVICE_ROLE_KEY;
if (!URL_ || !KEY) throw new Error("Missing Supabase env vars");

const admin = createClient(URL_, KEY, { auth: { autoRefreshToken: false, persistSession: false } });

// ---- data pools ----
// Must match the canonical names in app/browse/page.tsx COLLEGE_ID_TO_NAME,
// since the browse college filter matches on profiles.college exactly.
const COLLEGES = [
  "Chancellor College (KC)",
  "Sultan Alaeddin Suleiman Shah College (KOSASS)",
  "Pendeta Za'ba College (KPZ)",
  "Tun Dr Ismail College (KTDI)",
  "Tenth College (K10)",
  "Twelfth College (K12)",
  "Fourteenth College (K14)",
  "Aishah Ghani College (KTAG)",
  "Mustaffa Babjee College (KMB)",
  "Off-campus accommodation",
];
const BLOCKS = { "Chancellor College (KC)": "Murni", "Tun Dr Ismail College (KTDI)": "Mawar", "Tenth College (K10)": "Blok A", "Twelfth College (K12)": "L1", "Pendeta Za'ba College (KPZ)": "Arif", "Sultan Alaeddin Suleiman Shah College (KOSASS)": "Rusa", "Fourteenth College (K14)": "P1", "Aishah Ghani College (KTAG)": "L2", "Mustaffa Babjee College (KMB)": "Blok B" };
const FACULTIES = [
  "Faculty of Engineering", "Faculty of Science", "Faculty of Computer Science & Information Technology",
  "Faculty of Economics & Management", "Faculty of Medicine & Health Sciences", "Faculty of Agriculture",
  "Faculty of Business & Economics", "Faculty of Human Ecology",
];
const YEARS = ["Year 1", "Year 2", "Year 3", "Year 4", "Postgraduate"];
const CATEGORIES = ["Clothing", "Electronics", "Books", "Sports", "Kitchen", "Tools", "Other"];

const FIRST = ["Amin", "Nurul", "Wei Jian", "Siti", "Arjun", "Mei Ling", "Hafiz", "Priya", "Daniel", "Aisyah", "Kumar", "Farah", "Zul", "Grace", "Irfan"];
const LAST = ["Hassan", "Abdullah", "Tan", "Ibrahim", "Raj", "Lim", "Osman", "Nair", "Wong", "Rahman", "Lee", "Ahmad"];

const ITEM_TITLES = {
  Clothing: ["Rain jacket", "Graduation robe", "Batik shirt", "Formal blazer", "Hiking pants", "Sports jersey", "Hoodie (size L)", "Baju kurung"],
  Electronics: ["Bluetooth speaker", "Power bank 20000mAh", "Desk lamp (LED)", "Wireless mouse", "HDMI cable 3m", "USB-C hub", "Scientific calculator", "Extension cord"],
  Books: ["Organic Chemistry textbook", "Linear Algebra textbook", "Data Structures textbook", "Microeconomics notes", "IELTS prep book", "Anatomy atlas", "Programming in C book", "Statics & Dynamics textbook"],
  Sports: ["Badminton racket", "Yoga mat", "Football (size 5)", "Table tennis paddle", "Resistance bands set", "Bicycle helmet", "Basketball", "Dumbbells 5kg pair"],
  Kitchen: ["Rice cooker (1.8L)", "Electric kettle", "Non-stick pan", "Sandwich maker", "Blender portable", "Food container set", "Hot pot", "Microwave-safe bowls"],
  Tools: ["Screwdriver set", "Handheld vacuum", "Utility knife", "Measuring tape", "Ironing board", "Sewing kit", "Toolkit box", "Step ladder (small)"],
  Other: ["Study table lamp", "Laundry basket", "Travel backpack 40L", "Umbrella (large)", "Board games set", "Whiteboard small", "Cloth hangers (20)", "Sleeping bag"],
};
const PRICE_NOTES = ["Free", "Free", "RM2/day", "RM5/day", "RM3/day", "Negotiable", "RM10 deposit (refundable)", "Free with refill"];
const CONTACTS = ["whatsapp", "sms", "telegram", "email"];

// 12 generic placeholder images (seed-XX.jpg) referenced by many listings.
const IMAGE_COUNT = 12;
const IMG_PREFIX = "seed-images/seed";

// ---- helpers ----
const rand = (n) => Math.floor(Math.random() * n);
const pick = (arr) => arr[rand(arr.length)];

async function ensureUsers() {
  const users = [];
  for (let i = 0; i < 10; i++) {
    const first = FIRST[i % FIRST.length];
    const last = pick(LAST);
    const email = `seed${i + 1}.${first.toLowerCase().replace(/\s/g, "")}.test@student.upm.edu.my`;
    // find existing by listing
    const { data: list } = await admin.auth.admin.listUsers({ page: 1, perPage: 500 });
    let user = list.users.find((u) => u.email === email);
    if (!user) {
      const { data, error } = await admin.auth.admin.createUser({
        email,
        password: "password123",
        email_confirm: true,
        user_metadata: { full_name: `${first} ${last}` },
      });
      if (error) throw new Error(`createUser ${email}: ${error.message}`);
      user = data.user;
    }
    const college = COLLEGES[i % COLLEGES.length];
    const block = college === "Off-campus accommodation" ? null : BLOCKS[college];
    const { error: profErr } = await admin
      .from("profiles")
      .update({
        full_name: `${first} ${last}`,
        student_year: pick(YEARS),
        faculty: FACULTIES[i % FACULTIES.length],
        college,
        block,
        profile_completed: true,
      })
      .eq("id", user.id);
    if (profErr) throw new Error(`profile update ${email}: ${profErr.message}`);
    users.push({ id: user.id, email, name: `${first} ${last}` });
  }
  return users;
}

async function ensureImages() {
  const paths = [];
  for (let i = 1; i <= IMAGE_COUNT; i++) {
    const path = `${IMG_PREFIX}-${String(i).padStart(2, "0")}.jpg`;
    const { error } = await admin.storage.from("listing-images").upload(path, new ArrayBuffer(0), {
      contentType: "image/jpeg",
      upsert: true,
    });
    // placeholder: real bytes fetched below if this is a fresh upload
    if (error && !error.message.includes("The resource being uploaded") && !error.message.includes("already")) {
      // ignore duplicate errors; empty-file uploads will be replaced below
    }
    paths.push(path);
  }
  // fetch real placeholder bytes and upsert
  for (let i = 1; i <= IMAGE_COUNT; i++) {
    const path = `${IMG_PREFIX}-${String(i).padStart(2, "0")}.jpg`;
    const res = await fetch(`https://picsum.photos/seed/passit-${i}/800/600`);
    if (!res.ok) throw new Error(`picsum fetch failed: ${res.status}`);
    const buf = await res.arrayBuffer();
    const { error } = await admin.storage.from("listing-images").upload(path, buf, {
      contentType: "image/jpeg",
      upsert: true,
    });
    if (error) throw new Error(`upload ${path}: ${error.message}`);
  }
  return paths;
}

async function seedListings(users, imagePaths) {
  // which titles already exist?
  const { data: existing } = await admin.from("listings").select("title").eq("title", "[seed] marker").maybeSingle();
  const { count } = await admin.from("listings").select("id", { count: "exact", head: true }).like("title", "[seed]%");
  console.log(`Existing [seed] listings: ${count ?? 0}`);

  let created = 0;
  const perUser = Math.floor(100 / users.length); // 10 each
  const target = 100;

  for (let n = 0; n < target; n++) {
    const user = users[n % users.length];
    const category = CATEGORIES[n % CATEGORIES.length];
    const titles = ITEM_TITLES[category];
    const baseTitle = `${titles[n % titles.length]}`;
    const title = `[seed] ${baseTitle} #${n + 1}`;

    // skip if already exists
    const { data: dupe } = await admin.from("listings").select("id").eq("title", title).maybeSingle();
    if (dupe) continue;

    const contactMethod = CONTACTS[n % CONTACTS.length];
    const contactValue =
      contactMethod === "whatsapp" || contactMethod === "sms"
        ? `6012${String(30000000 + n).slice(0, 8)}`
        : contactMethod === "telegram"
          ? `@seed_lender_${n + 1}`
          : `${user.email}`;

    // status mix: mostly available, some temp
    const status = n % 11 === 5 ? "unavailable_temp" : "available";
    const daysAgo = rand(60);
    const { data: listing, error } = await admin
      .from("listings")
      .insert({
        owner_id: user.id,
        title,
        description: `Seeded sample listing — ${baseTitle.toLowerCase()} in good condition, from ${user.name} (${category.toLowerCase()}).`,
        price_note: pick(PRICE_NOTES),
        category,
        contact_method: contactMethod,
        contact_value: contactValue,
        status,
        unavailable_until: status === "unavailable_temp" ? new Date(Date.now() + (3 + rand(10)) * 864e5).toISOString().slice(0, 10) : null,
        last_confirmed_at: new Date(Date.now() - daysAgo * 864e5).toISOString(),
        created_at: new Date(Date.now() - daysAgo * 864e5).toISOString(),
        updated_at: new Date(Date.now() - daysAgo * 864e5).toISOString(),
      })
      .select("id")
      .single();
    if (error) throw new Error(`insert listing ${title}: ${error.message}`);
    created++;

    await admin.from("availability_confirmations").insert({
      listing_id: listing.id,
      confirmed_at: new Date(Date.now() - daysAgo * 864e5).toISOString(),
      result: status === "unavailable_temp" ? "temp" : "available",
    });

    // 1-3 images from the shared pool
    const imgCount = 1 + rand(3);
    const startIdx = n % (IMAGE_COUNT - imgCount);
    const rows = [];
    for (let k = 0; k < imgCount; k++) {
      rows.push({ listing_id: listing.id, storage_path: imagePaths[startIdx + k], sort_order: k });
    }
    const { error: imgErr } = await admin.from("listing_images").insert(rows);
    if (imgErr) throw new Error(`insert images for ${title}: ${imgErr.message}`);
  }
  return created;
}

const users = await ensureUsers();
console.log(`Users ready: ${users.length}`);
const imagePaths = await ensureImages();
console.log(`Images ready: ${imagePaths.length}`);
const created = await seedListings(users, imagePaths);
console.log(`Listings created: ${created}`);
console.log("Done.");
