import { formatINR, getTrustedCoursePricingContext } from "@/lib/coursePricing";
import { CHAMPION_BATCH } from "@/lib/champion-batch";
import { ANM_GNM_EXAM, ANM_GNM_SUBJECTS } from "@/lib/anm-gnm-exam";

export const COURSE_SUBJECTS = ANM_GNM_SUBJECTS;

export function getTrustedCourseFacts() {
  return [
    "medhaup's regular ANM/GNM entrance course is a 12-month, 100% online preparation program for the WBJEEB ANM(R) and GNM Common Entrance Test in West Bengal, targeting the 2027 cycle. The CHAMPION batch has separate fees and access terms.",
    "medhaup offers the following courses: ANM/GNM entrance (/course), JENPAS(UG) (/jenpas-ug), JEPBN (/jepbn), JEMScN (/jemscn), ANM years 1–2 (/anm), GNM years 1–3 (/gnm), D.Pharmacy years 1–2 (/d-pharmacy), NORCET (/norcet) and RRB Nursing (/rrb-nursing). Course-specific enrolment enquiries are available at each page's #enrolment section, except ANM/GNM entrance which uses /admission. medhaup does not offer NEET or JEE courses. The duration, fees and features below refer only to the ANM/GNM entrance course; do not apply them to other courses.",
    "Teaching and learning support are available in Bengali and English.",
    getTrustedCoursePricingContext(),
    `${CHAMPION_BATCH.name} is a separate batch offer at ${formatINR(CHAMPION_BATCH.offerPrice)} (listed regular price ${formatINR(CHAMPION_BATCH.regularPrice)}), with ${formatINR(CHAMPION_BATCH.joiningAmount)} to join and ${formatINR(CHAMPION_BATCH.remainingAmount)} remaining according to the applicable payment schedule. Its access lasts until the ANM/GNM 2027 entrance examination, subject to the platform's access policy. See /admission for the current offer; do not describe it as the regular 12-month plan or invent an offer expiry or payment due dates.`,
    "One enrolment includes live interactive classes, recordings of every class, bilingual chapter-wise notes, exam-pattern mock tests, previous-year-question solutions, and doubt support throughout the course.",
    "If a student misses a live class, the listed course includes a recording to rewatch during the course period.",
    "Admission can be started from /admission through the medhaup app or by requesting a callback. App users pay inside the app. The website itself does not collect payment. Callback requests are normally answered by call or WhatsApp within 24 hours, and the fee is confirmed before payment.",
    "Arushi is identified on medhaup as the founder and lead instructor with more than eight years of teaching experience and a particular focus on explaining Biology. Do not infer any other teacher details.",
    "Useful medhaup routes are /course for full ANM/GNM course details, /admission for enrolment, /norcet for NORCET preparation and /rrb-nursing for RRB Nursing preparation, /syllabus for the subject breakdown, /pyq for previous-year papers, /current-affairs for current-affairs material, /resources for free materials, and /blogs for preparation articles.",
    `medhaup is an independent preparation platform, not WBJEEB. Current eligibility, exam dates, paper rules, applications, and counselling rules must be verified from the official WBJEEB ANM/GNM page: ${ANM_GNM_EXAM.officialUrl}.`,
    `The displayed subject question counts are from the WBJEEB ${ANM_GNM_EXAM.referenceYear} bulletin, pages 7–8: ${ANM_GNM_EXAM.bulletinUrl}. The ${ANM_GNM_EXAM.referenceYear} paper has ${ANM_GNM_EXAM.questions} questions, ${ANM_GNM_EXAM.marks} marks and ${ANM_GNM_EXAM.minutes} minutes. ${ANM_GNM_EXAM.preparationNote} Do not present the 2026 pattern as confirmed 2027 rules.`,
  ];
}
