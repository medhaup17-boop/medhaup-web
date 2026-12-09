import type { Metadata } from "next";
import Link from "next/link";
import { SITE_URL } from "@/lib/seo";

import Hero from "@/components/sections/Hero";
import ChampionBatch from "@/components/sections/ChampionBatch";
import NursingPrepBenefits from "@/components/sections/NursingPrepBenefits";
import StudentReviews from "@/components/sections/StudentReviews";
import PreviousYearPapers from "@/components/sections/PreviousYearPapers";
import OngoingBatch from "@/components/sections/OngoingBatch";
import SubjectSyllabus from "@/components/sections/SubjectSyllabus";
import WhyMedhaUp from "@/components/sections/WhyMedhaup";
import NorcetTeaser from "@/components/sections/NorcetTeaser";
import GnmTeaser from "@/components/sections/GnmTeaser";
import AnmTeaser from "@/components/sections/AnmTeaser";
import RrbTeaser from "@/components/sections/RrbTeaser";
import JenpasTeaser from "@/components/sections/JenpasTeaser";
import NursingEntranceTeaser from "@/components/sections/NursingEntranceTeaser";
import DPharmacyTeaser from "@/components/sections/DPharmacyTeaser";
import BlogHighlights from "@/components/sections/Bloghighlights";
import {
  getBatches,
  getPosts,
  getPYQs,
  getSubjects,
  getSyllabusDownloads,
} from "@/lib/data";

/* -------------------------------------------------------------------------- */
/*                                  SEO CONFIG                                */
/* -------------------------------------------------------------------------- */
const PAGE_TITLE = "ANM GNM 2027 Preparation | WBJEEB Nursing Exam | medhaup";

const PAGE_DESCRIPTION =
  "Prepare for WBJEEB ANM(R) & GNM 2027 with medhaup: Bengali & English classes, syllabus, PYQs, current affairs, practice and admission guidance.";

const BASE_KEYWORDS = [
  "ANM GNM 2027",
  "ANM GNM 2027 preparation",
  "ANM GNM preparation",
  "ANM GNM coaching",
  "ANM GNM online coaching",
  "ANM GNM West Bengal",
  "ANM GNM",
  "WBJEEB ANM GNM",
  "WBJEEB ANM GNM 2027",
  "WBJEEB ANM GNM preparation",
  "WBJEEB nursing entrance exam",
  "West Bengal nursing entrance exam",
  "West Bengal ANM GNM",
  "ANM nursing entrance exam",
  "GNM nursing entrance exam",
  "ANM GNM syllabus",
  "ANM GNM syllabus 2027",
  "ANM GNM previous year question paper",
  "ANM GNM PYQ",
  "ANM GNM question paper",
  "ANM GNM mock test",
  "ANM GNM current affairs",
  "ANM GNM life science",
  "ANM GNM physical science",
  "ANM GNM mathematics",
  "ANM GNM English",
  "ANM GNM general knowledge",
  "ANM GNM logical reasoning",
  "ANM GNM Bengali coaching",
  "ANM GNM English coaching",
  "nursing entrance coaching West Bengal",
  "nursing entrance preparation West Bengal",
  "NORCET",
  "NORCET preparation",
  "NORCET coaching West Bengal",
  "AIIMS Nursing Officer exam preparation",
  "medhaup",
  "Medha Up",
];

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),

  title: { absolute: PAGE_TITLE },

  description: PAGE_DESCRIPTION,

  applicationName: "medhaup",

  authors: [
    {
      name: "medhaup",
      url: SITE_URL,
    },
  ],

  creator: "medhaup",
  publisher: "medhaup",

  category: "Education",

  keywords: BASE_KEYWORDS,

  alternates: {
    canonical: SITE_URL,
  },

  robots: {
    index: true,
    follow: true,
    nocache: false,

    googleBot: {
      index: true,
      follow: true,
      noimageindex: false,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },

  openGraph: {
    type: "website",
    locale: "en_IN",
    url: SITE_URL,
    siteName: "medhaup",
    title: PAGE_TITLE,
    description: PAGE_DESCRIPTION,

    images: [
      {
        url: `${SITE_URL}/opengraph-image`,
        width: 1200,
        height: 630,
        alt: "medhaup ANM GNM entrance exam preparation",
      },
    ],
  },

  twitter: {
    card: "summary_large_image",
    title: PAGE_TITLE,
    description: PAGE_DESCRIPTION,
    images: [`${SITE_URL}/opengraph-image`],
  },

  referrer: "origin-when-cross-origin",

  formatDetection: {
    email: false,
    address: false,
    telephone: false,
  },

  other: {
    "geo.region": "IN-WB",
    "geo.placename": "West Bengal",
  },
};

/* -------------------------------------------------------------------------- */
/*                                SEO CONTENT                                 */
/* -------------------------------------------------------------------------- */

const RESOURCE_LINKS = [
  {
    href: "/course",
    title: "ANM & GNM Course",
  },
  {
    href: "/norcet",
    title: "NORCET Preparation",
  },
  {
    href: "/syllabus",
    title: "ANM GNM Syllabus",
  },
  {
    href: "/pyq",
    title: "ANM GNM Previous Year Questions",
  },
  {
    href: "/current-affairs",
    title: "ANM GNM Current Affairs",
  },
  {
    href: "/resources",
    title: "Free Preparation Resources",
  },
  {
    href: "/blogs",
    title: "ANM GNM Preparation Guides",
  },
];

const FAQS = [
  {
    question: "Which courses are available?",
    answer:
      "ANM/GNM entrance, JENPAS(UG), JEPBN, JEMScN, NORCET and RRB Nursing, plus year-wise ANM, GNM and D.Pharmacy courses.",
  },
  {
    question: "Are medhaup classes available in Bengali and English?",
    answer:
      "Yes. Classes are taught in Bengali and English.",
  },
  {
    question: "Which subjects are covered for ANM GNM preparation?",
    answer:
      "Life Science, Physical Science, Mathematics, Basic English, General Knowledge and Logical Reasoning.",
  },
  {
    question: "Does medhaup offer NORCET preparation?",
    answer:
      "GNM and B.Sc Nursing students can explore the exam pattern, subjects and syllabus on the NORCET page and send an enrolment enquiry for current fees and batch timings.",
  },
  {
    question: "Can I get ANM GNM syllabus and previous year questions?",
    answer:
      "Find published syllabus PDFs, previous-year papers and study notes in the Syllabus, PYQs and Resources sections.",
  },
];

/* -------------------------------------------------------------------------- */
/*                             STRUCTURED DATA                                */
/* -------------------------------------------------------------------------- */

const structuredData = {
  "@context": "https://schema.org",

  "@graph": [
    {
      "@type": "WebPage",
      "@id": `${SITE_URL}/#webpage`,

      url: SITE_URL,

      name: PAGE_TITLE,

      headline: "WBJEEB ANM & GNM 2027 Preparation",

      description: PAGE_DESCRIPTION,

      isPartOf: {
        "@id": `${SITE_URL}/#website`,
      },

      about: {
        "@id": `${SITE_URL}/#organization`,
      },

      primaryImageOfPage: {
        "@type": "ImageObject",
        url: `${SITE_URL}/arushi.png`,
        width: 880,
        height: 1040,
      },

      inLanguage: ["en-IN", "bn-IN"],

      potentialAction: {
        "@type": "ReadAction",
        target: [SITE_URL],
      },
    },

    /* ---------------------------------------------------------------------- */
    /* Course                                                                  */
    /* ---------------------------------------------------------------------- */

    {
      "@type": "Course",
      "@id": `${SITE_URL}/course#course`,

      name: "WBJEEB ANM(R) & GNM 2027 Preparation",

      alternateName: ["ANM GNM 2027 Preparation", "ANM GNM Entrance Coaching"],

      description:
        "Focused preparation for West Bengal's WBJEEB ANM(R) & GNM nursing entrance examination with Bengali and English concept classes, subject-wise preparation and exam-oriented practice.",

      url: `${SITE_URL}/course`,

      provider: {
        "@id": `${SITE_URL}/#organization`,
      },

      inLanguage: ["en-IN", "bn-IN"],

      audience: {
        "@type": "EducationalAudience",
        educationalRole: "student",
      },

      about: [
        {
          "@type": "Thing",
          name: "Life Science",
        },
        {
          "@type": "Thing",
          name: "Physical Science",
        },
        {
          "@type": "Thing",
          name: "Mathematics",
        },
        {
          "@type": "Thing",
          name: "Basic English",
        },
        {
          "@type": "Thing",
          name: "General Knowledge",
        },
        {
          "@type": "Thing",
          name: "Logical Reasoning",
        },
      ],
    },

    /* ---------------------------------------------------------------------- */
    /* FAQ                                                                     */
    /* ---------------------------------------------------------------------- */

    {
      "@type": "FAQPage",
      "@id": `${SITE_URL}/#faq`,

      mainEntity: FAQS.map((faq) => ({
        "@type": "Question",
        name: faq.question,

        acceptedAnswer: {
          "@type": "Answer",
          text: faq.answer,
        },
      })),
    },
  ],
};

/* -------------------------------------------------------------------------- */
/*                                  PAGE                                      */
/* -------------------------------------------------------------------------- */

export const revalidate = 60;

export default async function Home() {
  const [batches, subjects, downloads, posts, papers] = await Promise.all([
    getBatches(),
    getSubjects(),
    getSyllabusDownloads(),
    getPosts(),
    getPYQs(),
  ]);

  /* Latest three published posts for the homepage showcase */
  const latestPosts = posts.slice(0, 3);

  return (
    <>
      {/* -------------------------------------------------------------------- */}
      {/* JSON-LD Structured Data                                              */}
      {/* -------------------------------------------------------------------- */}

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(structuredData).replace(/</g, "\\u003c"),
        }}
      />

      <main>
        {/* ------------------------------------------------------------------ */}
        {/* Existing Homepage Sections                                         */}
        {/* ------------------------------------------------------------------ */}

        <Hero downloads={downloads} />
        <ChampionBatch />
        <NursingPrepBenefits />
        <StudentReviews />
        <PreviousYearPapers papers={papers} />
        {/* No published batch → section disappears (admissions closed) */}
        {batches.length > 0 && <OngoingBatch batches={batches} />}

        <WhyMedhaUp />

        {/* Nursing recruitment and entrance courses */}
        <NorcetTeaser />
        <RrbTeaser />
        <JenpasTeaser />
        <NursingEntranceTeaser />
        <AnmTeaser />
        <GnmTeaser />
        <DPharmacyTeaser />

        {subjects.length > 0 && <SubjectSyllabus subjects={subjects} />}

        {/* ------------------------------------------------------------------ */}
        {/* Study resources                                                    */}
        {/* ------------------------------------------------------------------ */}

        <section
          aria-labelledby="anm-gnm-preparation-heading"
          className="bg-white py-20 sm:py-28"
        >
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="mx-auto max-w-3xl text-center">
              <h2
                id="anm-gnm-preparation-heading"
                className="font-heading text-3xl font-extrabold leading-tight text-navy sm:text-4xl"
              >
                Study resources
              </h2>
            </div>

            <nav aria-label="ANM GNM preparation resources" className="mt-8">
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {RESOURCE_LINKS.map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    className="group flex items-center justify-between gap-4 rounded-2xl border border-navy/10 bg-cream p-6 transition-all duration-300 hover:-translate-y-1 hover:border-orange/40 hover:shadow-lg hover:shadow-navy/10"
                  >
                    <h3 className="font-heading text-lg font-bold text-navy transition-colors group-hover:text-orange">
                      {item.title}
                    </h3>

                    <span
                      aria-hidden="true"
                      className="text-orange transition-transform group-hover:translate-x-1"
                    >
                      →
                    </span>
                  </Link>
                ))}
              </div>
            </nav>

          </div>
        </section>

        {/* ------------------------------------------------------------------ */}
        {/* Latest Blog Posts Showcase                                         */}
        {/* ------------------------------------------------------------------ */}

        {latestPosts.length > 0 && <BlogHighlights posts={latestPosts} />}

        {/* ------------------------------------------------------------------ */}
        {/* SEO FAQ Section                                                     */}
        {/* ------------------------------------------------------------------ */}

        <section
          id="faq"
          aria-labelledby="faq-heading"
          className="bg-cream py-20 sm:py-28"
        >
          <div className="mx-auto max-w-4xl px-4 sm:px-6">
            <div className="text-center">
              <h2
                id="faq-heading"
                className="font-heading text-3xl font-extrabold leading-tight text-navy sm:text-4xl"
              >
                Frequently asked questions
              </h2>
            </div>

            <div className="mt-12 space-y-4">
              {FAQS.map((faq) => (
                <details
                  key={faq.question}
                  className="group rounded-2xl border border-navy/10 bg-white px-6 py-5 shadow-sm"
                >
                  <summary className="font-heading cursor-pointer list-none pr-8 text-base font-bold text-navy sm:text-lg">
                    <span className="flex items-center justify-between gap-4">
                      {faq.question}

                      <span
                        aria-hidden="true"
                        className="shrink-0 text-2xl font-normal leading-none text-orange transition-transform duration-200 group-open:rotate-45"
                      >
                        +
                      </span>
                    </span>
                  </summary>

                  <p className="mt-4 max-w-3xl pr-4 text-sm leading-7 text-navy/65 sm:text-base">
                    {faq.answer}
                  </p>
                </details>
              ))}
            </div>

            <div className="mt-10 text-center">
              <Link
                href="/admission"
                className="inline-flex items-center justify-center rounded-full bg-orange px-7 py-3.5 font-semibold text-white shadow-lg shadow-orange/25 transition-all duration-200 hover:bg-orange-dark hover:shadow-xl"
              >
                Start ANM GNM 2027 Preparation
              </Link>
            </div>
          </div>
        </section>
      </main>
    </>
  );
}
