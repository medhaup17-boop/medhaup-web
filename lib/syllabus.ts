import { ANM_GNM_EXAM, ANM_GNM_SUBJECTS } from "@/lib/anm-gnm-exam";

export type SyllabusDownload = {
  /** Shown in the dropdown */
  label: string;
  /** Small caption under the label */
  caption: string;
  /** Path inside /public — drop the real PDF there with this exact name */
  fileUrl: string;
  /** Filename the user's browser saves the file as */
  fileName: string;
};

/* ================================================================
   Legacy sample data. Public pages read published CMS data via lib/data.ts.
   Verify that the referenced PDFs exist before publishing these entries.
================================================================ */

export type SubjectSyllabus = {
  /** Stable id — also keys the icon map in the section component */
  id: string;
  name: string;
  /** One line on what the subject covers in this exam */
  blurb: string;
  /** MCQs in the referenced 2026 paper; not confirmed 2027 rules. */
  questions: number;
  /** Path inside /public — drop the real PDF there with this exact name */
  fileUrl: string;
  /** Filename the user's browser saves the file as */
  fileName: string;
};

export const SUBJECT_SYLLABI: SubjectSyllabus[] = ANM_GNM_SUBJECTS.map((subject) => {
  // Preserve the original file paths and icon keys for the two renamed subjects.
  const id = subject.id === "life-science" ? "biology"
    : subject.id === "basic-english" ? "english" : subject.id;
  return {
    id,
    name: subject.name,
    blurb: `${subject.summary} Counts follow the ${ANM_GNM_EXAM.referenceYear} WBJEEB bulletin; check the 2027 bulletin for that cycle's rules.`,
    questions: subject.questions,
    fileUrl: `/resources/syllabus/${id}-syllabus.pdf`,
    fileName: `medhaup_${id.replaceAll("-", "_")}_syllabus.pdf`,
  };
});

/* ----------------------------------------------------------------
   To update a syllabus PDF: drop the new file into
   /public/resources/ with the matching name below. Nothing else
   to touch.
----------------------------------------------------------------- */
export const SYLLABUS_DOWNLOADS: SyllabusDownload[] = [
  {
    label: "Download in English",
    caption: "2026 ANM/GNM syllabus reference · PDF",
    fileUrl: "/resources/anm-gnm-syllabus-2026-english.pdf",
    fileName: "medhaup-ANM-GNM-Syllabus-2026-English.pdf",
  },
  {
    label: "বাংলায় ডাউনলোড করুন",
    caption: "২০২৬ ANM/GNM সিলেবাস · PDF",
    fileUrl: "/resources/anm-gnm-syllabus-2026-bengali.pdf",
    fileName: "medhaup-ANM-GNM-Syllabus-2026-Bengali.pdf",
  },
];
