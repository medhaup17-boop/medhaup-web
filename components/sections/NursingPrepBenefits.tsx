import { CircleUserRound, ClipboardCheck, Languages } from "lucide-react";

const BENEFITS = [
  {
    icon: CircleUserRound,
    label: "Learn with",
    title: "Expert Guidance",
    description: "live classes and ongoing doubt support",
  },
  {
    icon: Languages,
    label: "Understand in",
    title: "Bengali & English",
    description: "clear explanations that build confidence",
  },
  {
    icon: ClipboardCheck,
    label: "Prepare with",
    title: "Exam-Focused Practice",
    description: "mock tests, PYQs and chapter-wise MCQs",
  },
];

export default function NursingPrepBenefits() {
  return (
    <section
      id="nursing-prep-benefits"
      aria-labelledby="nursing-prep-benefits-heading"
      className="scroll-mt-24 bg-cream py-16 sm:py-20 lg:py-24"
    >
      <div className="mx-auto max-w-6xl px-4 text-center sm:px-6">
        <h2
          id="nursing-prep-benefits-heading"
          className="font-heading text-2xl font-bold leading-tight tracking-tight text-navy sm:text-3xl lg:text-[2rem]"
        >
          Why Choose medhaup for Nursing Exam Preparation
        </h2>
        <p className="mx-auto mt-5 max-w-4xl text-base leading-7 text-navy/65 sm:text-[17px]">
          Build clear concepts with Bengali and English explanations, guided
          classes and focused practice. Get the support you need for your
          ANM/GNM preparation, from your first lesson to revision.
        </p>

        <ul className="mt-10 grid gap-10 sm:mt-12 sm:grid-cols-3 sm:gap-6 lg:gap-12">
          {BENEFITS.map(({ icon: Icon, label, title, description }) => (
            <li key={title} className="flex flex-col items-center">
              <span className="grid h-20 w-20 place-items-center rounded-full bg-orange/15 text-orange-dark">
                <Icon size={40} strokeWidth={1.5} aria-hidden="true" />
              </span>
              <p className="mt-5 text-base leading-7 text-navy/65">{label}</p>
              <h3 className="font-heading mt-1 text-xl font-bold leading-8 text-orange-dark lg:text-2xl">
                {title}
              </h3>
              <p className="mt-1 max-w-72 text-base leading-7 text-navy/65">
                {description}
              </p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
