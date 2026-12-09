"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import { useCourseMotion } from "@/components/ui/useCourseMotion";
import { NURSING_ENTRANCE_COURSES } from "@/lib/nursing-entrance-catalog";

export default function NursingEntranceTeaser() {
  const { reveal, reduceMotion } = useCourseMotion();
  return (
    <section
      aria-labelledby="nursing-entrance-teaser-heading"
      className="bg-cream px-4 py-14 sm:px-6 sm:py-20"
    >
      <div className="mx-auto max-w-6xl">
        <motion.div {...reveal()} className="max-w-2xl">
          <h2
            id="nursing-entrance-teaser-heading"
            className="font-heading text-3xl font-extrabold leading-tight text-navy sm:text-4xl"
          >
            JEPBN &amp; JEMScN preparation
          </h2>
        </motion.div>
        <div className="mt-8 grid gap-5 md:grid-cols-2">
          {NURSING_ENTRANCE_COURSES.map((course, index) => (
            <motion.article
              key={course.id}
              {...reveal(index * 0.1)}
              className="flex flex-col rounded-3xl border border-navy/10 bg-white p-6 sm:p-8"
            >
              <h3 className="font-heading text-4xl font-extrabold text-navy">
                {course.name}
              </h3>
              <p className="mt-3 text-lg font-semibold text-orange-dark">
                {course.degree}
              </p>
              <p className="mb-7 mt-3 text-xs font-bold text-navy/55">
                {course.audience}
              </p>
              <motion.div
                whileHover={reduceMotion ? undefined : { y: -2 }}
                className="mt-auto"
              >
                <Link
                  href={course.path}
                  className="flex items-center justify-center gap-2 rounded-full bg-navy px-6 py-3.5 text-sm font-semibold text-white transition-colors hover:bg-navy-dark focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-orange"
                >
                  Explore {course.name}
                  <ArrowRight size={17} aria-hidden="true" />
                </Link>
              </motion.div>
            </motion.article>
          ))}
        </div>
      </div>
    </section>
  );
}
