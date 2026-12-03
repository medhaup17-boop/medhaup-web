import { getBatches } from "@/lib/data";
import AdmissionPageContent from "@/components/sections/admission/AdmissionPageContent";
import JsonLd from "@/components/seo/JsonLd";
import { absoluteUrl, createPageMetadata, createPageSchema } from "@/lib/seo";
import { CHAMPION_BATCH } from "@/lib/champion-batch";
import { formatINR } from "@/lib/coursePricing";

export const revalidate = 60;

const title = "ANM/GNM 2027 Course Admission";
const description = `Join medhaup's ${CHAMPION_BATCH.name} for ANM/GNM 2027. Black Friday Sale: ${formatINR(CHAMPION_BATCH.offerPrice)} total, join with ${formatINR(CHAMPION_BATCH.joiningAmount)}. Get personal admission guidance in Bengali or English.`;

export const metadata = createPageMetadata({
  title,
  description,
  path: "/admission",
  keywords: [
    "ANM GNM 2027 admission",
    "ANM GNM online course admission",
    "ANM GNM course fees",
  ],
});

export default async function AdmissionPage() {
  const batches = await getBatches();
  const batch =
    batches.find(
      (item) => /\bchampion\b/i.test(item.name) && /\b2027\b/.test(item.name),
    ) ?? null;
  const schema = createPageSchema({
    path: "/admission",
    name: `${title} | medhaup`,
    description,
    breadcrumbs: [
      { name: "Home", path: "/" },
      { name: "Course", path: "/course" },
      { name: "Admission", path: "/admission" },
    ],
    mainEntity: {
      "@type": "Course",
      "@id": `${absoluteUrl("/admission")}#champion-course`,
      name: CHAMPION_BATCH.name,
      provider: { "@id": `${absoluteUrl("/")}#organization` },
      description: `${CHAMPION_BATCH.name}: ${formatINR(CHAMPION_BATCH.offerPrice)} total, including the ${formatINR(CHAMPION_BATCH.joiningAmount)} joining payment. Access until the ANM/GNM 2027 examination, subject to the platform's access policy.`,
      hasCourseInstance: {
        "@type": "CourseInstance",
        "@id": `${absoluteUrl("/admission")}#champion-batch-2027`,
        name: batch?.name ?? CHAMPION_BATCH.name,
        courseMode: "Online",
        inLanguage: ["Bengali", "English"],
        offers: {
          "@type": "Offer",
          name: `${CHAMPION_BATCH.name} full course fee`,
          price: CHAMPION_BATCH.offerPrice,
          priceCurrency: "INR",
          url: absoluteUrl("/admission"),
          description: `Join with ${formatINR(CHAMPION_BATCH.joiningAmount)}; ${formatINR(CHAMPION_BATCH.remainingAmount)} remains payable according to the applicable payment schedule.`,
        },
        ...(batch?.startDate ? { startDate: batch.startDate } : {}),
      },
    },
  });

  return (
    <>
      <JsonLd data={schema} />
      <AdmissionPageContent batch={batch} />
    </>
  );
}
