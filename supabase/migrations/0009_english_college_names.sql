-- Rewrite profile.college values to English-only names (drop BM "Kolej …"
-- variants and old "Tan Sri …" wordings). Code (lib/constants.ts) already
-- uses the new names; existing rows must match or filters/drop-downs miss them.

UPDATE public.profiles SET college = CASE college
  WHEN 'Chancellor College (Kolej Canselor)'            THEN 'Chancellor College (KC)'
  WHEN 'Kolej Canselor'                                 THEN 'Chancellor College (KC)'
  WHEN 'Kolej Pendeta Za''ba (KPZ)'                     THEN 'Pendeta Za''ba College (KPZ)'
  WHEN 'Pendeta Za''ba'                                 THEN 'Pendeta Za''ba College (KPZ)'
  WHEN 'Kolej Tun Dr Ismail (KTDI)'                     THEN 'Tun Dr Ismail College (KTDI)'
  WHEN 'Kolej Tun Dr Ismail'                            THEN 'Tun Dr Ismail College (KTDI)'
  WHEN 'Tan Sri Aishah Ghani College (KTAG)'            THEN 'Aishah Ghani College (KTAG)'
  WHEN 'Kolej Tan Sri Aishah Ghani (KTAG)'              THEN 'Aishah Ghani College (KTAG)'
  WHEN 'Kolej Tan Sri Aishah Ghani'                     THEN 'Aishah Ghani College (KTAG)'
  WHEN 'Tan Sri Mustaffa Babjee College (KMB)'          THEN 'Mustaffa Babjee College (KMB)'
  WHEN 'Kolej Tan Sri Mustaffa Babjee (KMB)'            THEN 'Mustaffa Babjee College (KMB)'
  WHEN 'Kolej Tan Sri Mustaffa Babjee'                  THEN 'Mustaffa Babjee College (KMB)'
  ELSE college
END
WHERE college IN (
  'Chancellor College (Kolej Canselor)', 'Kolej Canselor',
  'Kolej Pendeta Za''ba (KPZ)',          'Pendeta Za''ba',
  'Kolej Tun Dr Ismail (KTDI)',          'Kolej Tun Dr Ismail',
  'Tan Sri Aishah Ghani College (KTAG)', 'Kolej Tan Sri Aishah Ghani (KTAG)', 'Kolej Tan Sri Aishah Ghani',
  'Tan Sri Mustaffa Babjee College (KMB)', 'Kolej Tan Sri Mustaffa Babjee (KMB)', 'Kolej Tan Sri Mustaffa Babjee'
);
