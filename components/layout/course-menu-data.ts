import {
  BookOpen,
  GraduationCap,
  HeartPulse,
  Hospital,
  Pill,
  School,
  Stethoscope,
  TrainFront,
  type LucideIcon,
} from "lucide-react";
import { ANM_PATH } from "@/lib/anm";
import { DPHARMACY_PATH } from "@/lib/dpharmacy";
import { JENPAS_PATH } from "@/lib/jenpas";
import { JEPBN_PATH, JEMSCN_PATH } from "@/lib/nursing-entrance-catalog";
import { RRB_PATH } from "@/lib/rrb";

type CourseCategory = {
  id: string;
  label: string;
  summary: string;
  description: string;
  courses: {
    label: string;
    description: string;
    href: string;
    icon: LucideIcon;
  }[];
};

export const COURSE_CATEGORIES: CourseCategory[] = [
  {
    id: "entrance",
    label: "Nursing Entrance",
    summary: "ANM/GNM, JENPAS(UG), JEPBN, JEMScN",
    description: "Find preparation for your next step into nursing.",
    courses: [
      {
        label: "ANM/GNM Entrance",
        description: "WBJEEB entrance preparation",
        href: "/course",
        icon: Stethoscope,
      },
      {
        label: "JENPAS(UG)",
        description: "Undergraduate entrance",
        href: JENPAS_PATH,
        icon: School,
      },
      {
        label: "JEPBN",
        description: "Post Basic B.Sc. Nursing entrance",
        href: JEPBN_PATH,
        icon: BookOpen,
      },
      {
        label: "JEMScN",
        description: "M.Sc. Nursing entrance",
        href: JEMSCN_PATH,
        icon: GraduationCap,
      },
    ],
  },
  {
    id: "recruitment",
    label: "Nursing Recruitment",
    summary: "NORCET, RRB Nursing",
    description: "Prepare for nursing recruitment examinations.",
    courses: [
      {
        label: "NORCET",
        description: "Nursing Officer preparation",
        href: "/norcet",
        icon: Hospital,
      },
      {
        label: "RRB Nursing",
        description: "Railway nursing preparation",
        href: RRB_PATH,
        icon: TrainFront,
      },
    ],
  },
  {
    id: "nursing-studies",
    label: "Nursing Studies",
    summary: "ANM & GNM year-wise courses",
    description: "Build your understanding throughout your nursing course.",
    courses: [
      {
        label: "ANM",
        description: "1st & 2nd Year",
        href: ANM_PATH,
        icon: HeartPulse,
      },
      {
        label: "GNM",
        description: "1st, 2nd & 3rd Year",
        href: "/gnm",
        icon: Stethoscope,
      },
    ],
  },
  {
    id: "pharmacy",
    label: "Pharmacy Studies",
    summary: "D.Pharmacy year-wise courses",
    description: "Explore study support for your pharmacy diploma.",
    courses: [
      {
        label: "D.Pharmacy",
        description: "1st & 2nd Year",
        href: DPHARMACY_PATH,
        icon: Pill,
      },
    ],
  },
];

export const COURSE_NAV_LINKS = COURSE_CATEGORIES.flatMap((category) =>
  category.courses.map(({ label, href }) => ({ label, href })),
);
