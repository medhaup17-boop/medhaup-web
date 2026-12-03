// WBJEEB ANM(R) & GNM 2026 Information Bulletin, sections 2.3–2.5,
// printed pages 7–8. Keep this reference year explicit on 2027 preparation pages.
export const ANM_GNM_EXAM = {
  referenceYear: 2026,
  officialUrl: "https://wbjeeb.nic.in/anm-gnm/",
  bulletinUrl:
    "https://cdnbbsr.s3waas.gov.in/s3d2a27e83d429f0dcae6b937cf440aeb1/uploads/2026/03/202603191596813006.pdf",
  patternPage: 7,
  scoringPage: 8,
  questions: 100,
  marks: 115,
  minutes: 90,
  categoryOneQuestions: 85,
  categoryTwoQuestions: 15,
  preparationNote:
    "This is the 2026 exam pattern. Check the official WBJEEB bulletin for the 2027 examination before relying on these rules for that cycle.",
} as const;

// Question and mark counts are official; summaries describe preparation areas,
// rather than claiming to reproduce a detailed official topic list.
export const ANM_GNM_SUBJECTS = [
  {
    id: "life-science",
    name: "Life Science",
    questions: 40,
    marks: 50,
    summary: "Class 10-level Life Science; preparation includes human physiology, plant and animal biology, health and disease.",
  },
  {
    id: "physical-science",
    name: "Physical Science",
    questions: 20,
    marks: 25,
    summary: "Class 10-level Physics and Chemistry fundamentals, with concept revision and question practice.",
  },
  {
    id: "mathematics",
    name: "Mathematics",
    questions: 10,
    marks: 10,
    summary: "Class 10-level Mathematics, with arithmetic and problem-solving practice for accuracy and speed.",
  },
  {
    id: "basic-english",
    name: "Basic English",
    questions: 15,
    marks: 15,
    summary: "Class 12-equivalent Basic English; preparation includes grammar, vocabulary and comprehension. This section is in English only.",
  },
  {
    id: "general-knowledge",
    name: "General Knowledge",
    questions: 10,
    marks: 10,
    summary: "Class 12-equivalent General Knowledge; preparation includes general awareness and current affairs.",
  },
  {
    id: "logical-reasoning",
    name: "Logical Reasoning",
    questions: 5,
    marks: 5,
    summary: "Class 12-equivalent Logical Reasoning, with practice in patterns, series and reasoning problems. This section is in English only.",
  },
] as const;
