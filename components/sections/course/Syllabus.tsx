"use client";

import { motion } from "framer-motion";
import {
  Dna,
  Atom,
  Calculator,
  SpellCheck,
  Globe2,
  Puzzle,
} from "lucide-react";
import { ANM_GNM_EXAM, ANM_GNM_SUBJECTS } from "@/lib/anm-gnm-exam";
import { COURSE_DURATION_MONTHS } from "@/lib/coursePricing";

const SUBJECT_ICONS = {
  "life-science": Dna,
  "physical-science": Atom,
  mathematics: Calculator,
  "basic-english": SpellCheck,
  "general-knowledge": Globe2,
  "logical-reasoning": Puzzle,
};
const SUBJECTS = ANM_GNM_SUBJECTS.map((subject) => ({
  ...subject,
  icon: SUBJECT_ICONS[subject.id],
}));
const MAX_QUESTIONS = Math.max(...SUBJECTS.map((subject) => subject.questions));

export default function Syllabus() {
  return (
    <section
      id="syllabus"
      className="relative scroll-mt-24 overflow-hidden bg-navy/[0.04] py-20 sm:py-24"
    >
      {/* Dotted texture */}
      <div
        aria-hidden="true"
        className="absolute inset-0 opacity-[0.05]"
        style={{
          backgroundImage: "radial-gradient(#1a0c70 1px, transparent 1px)",
          backgroundSize: "22px 22px",
        }}
      />

      <div className="relative mx-auto max-w-6xl px-4 sm:px-6">
        {/* Heading */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
          className="mb-12 text-center"
        >
          <span className="inline-block rounded-full border border-orange/30 bg-orange/10 px-4 py-1.5 text-xs font-bold uppercase tracking-widest text-orange-dark">
            Syllabus
          </span>
          <h2 className="font-heading mt-4 text-3xl font-extrabold text-navy sm:text-4xl">
            Six subjects. <span className="text-orange">One plan.</span>
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-navy/60">
            Subject coverage for the regular {COURSE_DURATION_MONTHS}-month course, with question
            counts and marks from the {ANM_GNM_EXAM.referenceYear} WBJEEB bulletin.
            Topic summaries below describe our preparation focus.
          </p>
          <p className="mx-auto mt-3 max-w-2xl text-sm leading-relaxed text-navy/60">
            {ANM_GNM_EXAM.preparationNote}{" "}
            <a
              href={`${ANM_GNM_EXAM.bulletinUrl}#page=${ANM_GNM_EXAM.patternPage}`}
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-orange-dark underline underline-offset-4"
            >
              Official {ANM_GNM_EXAM.referenceYear} bulletin, pages 7–8
            </a>
          </p>
        </motion.div>

        {/* Subject cards */}
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {SUBJECTS.map((sub, i) => (
            <motion.article
              key={sub.name}
              initial={{ opacity: 0, y: 26 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-60px" }}
              transition={{ duration: 0.5, delay: i * 0.07 }}
              className="group flex flex-col rounded-3xl border border-navy/10 bg-white p-6 shadow-sm transition-all duration-300 hover:-translate-y-1.5 hover:border-orange/40 hover:shadow-xl hover:shadow-navy/10"
            >
              <div className="flex items-start justify-between">
                <span className="grid h-12 w-12 place-items-center rounded-xl bg-navy text-white transition-colors duration-300 group-hover:bg-orange">
                  <sub.icon size={22} />
                </span>
                <div className="text-right">
                  <p className="font-heading text-2xl font-extrabold leading-none text-navy">
                    {sub.questions}
                  </p>
                  <p className="mt-1 text-[11px] font-semibold uppercase tracking-wider text-navy/45">
                    Questions · {sub.marks} marks
                  </p>
                </div>
              </div>

              <h3 className="font-heading mt-4 text-lg font-bold text-navy">
                {sub.name}
              </h3>
              <p className="mt-2 flex-1 text-sm leading-relaxed text-navy/65">
                {sub.summary}
              </p>

              {/* Weightage bar */}
              <div className="mt-5">
                <div className="h-2 overflow-hidden rounded-full bg-navy/10">
                  <motion.div
                    initial={{ width: 0 }}
                    whileInView={{
                      width: `${(sub.questions / MAX_QUESTIONS) * 100}%`,
                    }}
                    viewport={{ once: true }}
                    transition={{
                      duration: 0.9,
                      delay: 0.2 + i * 0.08,
                      ease: "easeOut",
                    }}
                    className="h-full rounded-full bg-gradient-to-r from-orange to-orange-dark"
                  />
                </div>
                <p className="mt-1.5 text-[11px] font-medium text-navy/50">
                  Question count relative to the largest subject
                </p>
              </div>
            </motion.article>
          ))}
        </div>

      </div>
    </section>
  );
}
