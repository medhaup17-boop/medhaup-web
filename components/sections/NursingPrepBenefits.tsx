import { CircleUserRound, ClipboardCheck, Languages } from "lucide-react";

const BENEFITS = [
  {
    icon: CircleUserRound,
    title: "Live Classes",
    description: "Ongoing doubt support",
  },
  {
    icon: Languages,
    title: "Bengali & English",
    description: null,
  },
  {
    icon: ClipboardCheck,
    title: "Mock Tests & PYQs",
    description: "Chapter-wise MCQ practice",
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
          ANM/GNM classes and practice
        </h2>
        <ul className="mt-10 grid gap-10 sm:mt-12 sm:grid-cols-3 sm:gap-6 lg:gap-12">
          {BENEFITS.map(({ icon: Icon, title, description }) => (
            <li key={title} className="flex flex-col items-center">
              <span className="grid h-20 w-20 place-items-center rounded-full bg-orange/15 text-orange-dark">
                <Icon size={40} strokeWidth={1.5} aria-hidden="true" />
              </span>
              <h3 className="font-heading mt-5 text-xl font-bold leading-8 text-orange-dark lg:text-2xl">
                {title}
              </h3>
              {description && (
                <p className="mt-1 max-w-72 text-base leading-7 text-navy/65">
                  {description}
                </p>
              )}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
