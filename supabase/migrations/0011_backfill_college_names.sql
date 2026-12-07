-- Backfill profile.college values that were saved under pre-0009 spellings.
-- 0009 renamed colleges in the DB, but profiles completed afterwards through
-- the signup picker still stored old names (lib/colleges.ts fullName values
-- had drifted from the lib/constants.ts COLLEGE_BLOCKS keys). Rows with old
-- spellings silently miss feed filters and location pins. Maps the same
-- variants as 0009 — idempotent: only touches matching rows.

UPDATE public.profiles SET college = CASE college
  WHEN 'Chancellor College (Kolej Canselor)'   THEN 'Chancellor College (KC)'
  WHEN 'Kolej Canselor'                        THEN 'Chancellor College (KC)'
  WHEN 'Kolej Pendeta Za''ba (KPZ)'            THEN 'Pendeta Za''ba College (KPZ)'
  WHEN 'Pendeta Za''ba'                        THEN 'Pendeta Za''ba College (KPZ)'
  WHEN 'Kolej Tun Dr Ismail (KTDI)'            THEN 'Tun Dr Ismail College (KTDI)'
  WHEN 'Kolej Tun Dr Ismail'                   THEN 'Tun Dr Ismail College (KTDI)'
  WHEN 'Tan Sri Aishah Ghani College (KTAG)'   THEN 'Aishah Ghani College (KTAG)'
  WHEN 'Kolej Tan Sri Aishah Ghani (KTAG)'     THEN 'Aishah Ghani College (KTAG)'
  WHEN 'Kolej Tan Sri Aishah Ghani'            THEN 'Aishah Ghani College (KTAG)'
  WHEN 'Tan Sri Mustaffa Babjee College (KMB)' THEN 'Mustaffa Babjee College (KMB)'
  WHEN 'Kolej Tan Sri Mustaffa Babjee (KMB)'   THEN 'Mustaffa Babjee College (KMB)'
  WHEN 'Kolej Tan Sri Mustaffa Babjee'         THEN 'Mustaffa Babjee College (KMB)'
  ELSE college
END
WHERE college IN (
  'Chancellor College (Kolej Canselor)', 'Kolej Canselor',
  'Kolej Pendeta Za''ba (KPZ)',          'Pendeta Za''ba',
  'Kolej Tun Dr Ismail (KTDI)',          'Kolej Tun Dr Ismail',
  'Tan Sri Aishah Ghani College (KTAG)', 'Kolej Tan Sri Aishah Ghani (KTAG)', 'Kolej Tan Sri Aishah Ghani',
  'Tan Sri Mustaffa Babjee College (KMB)', 'Kolej Tan Sri Mustaffa Babjee (KMB)', 'Kolej Tan Sri Mustaffa Babjee'
);
