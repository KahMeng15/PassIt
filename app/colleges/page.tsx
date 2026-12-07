import CollegePicker from "./college-picker";
import { existsSync } from "node:fs";
import { join } from "node:path";

/**
 * College picker page — "College Screen" wireframe.
 * Server component: checks which college logos exist in public/colleges/
 * and passes the list down, so circles with no logo file yet fall back
 * to their abbreviation without any broken-image flicker.
 */
export default function CollegesPage() {
  const logosDir = join(process.cwd(), "public", "colleges");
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
  const logos = COLLEGE_IDS.filter((id) =>
    existsSync(join(logosDir, `${id}.webp`)),
  );

  return <CollegePicker availableLogos={logos} />;
}
