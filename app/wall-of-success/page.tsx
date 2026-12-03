import JsonLd from "@/components/seo/JsonLd";
import ComingSoon from "@/components/ui/ComingSoon";
import SuccessWall from "@/components/sections/success/SuccessWall";
import { getSuccessPhotos, hasPublishedContent } from "@/lib/data";
import { createPageMetadata, createPageSchema } from "@/lib/seo";

const title = "Wall of Success — Student Achievements";
const description =
  "Celebrate medhaup students and the learning journeys behind their proud academic achievements.";

export async function generateMetadata() {
  const hasContent = await hasPublishedContent("success_photos");
  return createPageMetadata({
    title,
    description: hasContent === false ? "No student achievement photos are currently published on the medhaup success wall." : description,
    index: hasContent !== false,
    path: "/wall-of-success",
    keywords: [
      "medhaup success stories",
      "student achievement gallery",
      "student success photos",
      "student results West Bengal",
    ],
  });
}

export const revalidate = 0;

export default async function WallOfSuccessPage() {
  const stories = await getSuccessPhotos();
  if (stories.length === 0) {
    return <ComingSoon empty title="Wall of Success" message="No student achievement photos are currently available. Learn about our team and teaching approach on the About page." />;
  }
  const schema = createPageSchema({
    type: "CollectionPage",
    path: "/wall-of-success",
    name: `${title} | medhaup`,
    description,
    breadcrumbs: [
      { name: "Home", path: "/" },
      { name: "Wall of Success", path: "/wall-of-success" },
    ],
    mainEntity: {
      "@type": "ItemList",
      name: "medhaup student success stories",
      numberOfItems: stories.length,
    },
  });

  return (
    <>
      <JsonLd data={schema} />
      <SuccessWall stories={stories} />
    </>
  );
}
