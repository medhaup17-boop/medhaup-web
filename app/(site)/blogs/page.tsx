import { getPosts, hasPublishedContent } from "@/lib/data";
import BlogsContent from "@/components/sections/blogs/BlogContent";
import ComingSoon from "@/components/ui/ComingSoon";
import JsonLd from "@/components/seo/JsonLd";
import { absoluteUrl, createPageMetadata, createPageSchema } from "@/lib/seo";

export const revalidate = 60;

const title = "ANM/GNM Preparation Blog: Tips & Strategy";
const description =
  "Read ANM/GNM study strategies, subject guides, exam updates and preparation tips for the WBJEEB nursing entrance exam from medhaup faculty.";

export async function generateMetadata() {
  const hasContent = await hasPublishedContent("blog_posts");
  return createPageMetadata({
    title,
    description: hasContent === false ? "No preparation articles are currently published on the medhaup blog." : description,
    index: hasContent !== false,
    path: "/blogs",
    keywords: [
      "ANM GNM preparation blog",
      "ANM GNM study tips",
      "ANM GNM exam strategy",
      "WBJEEB nursing exam updates",
    ],
  });
}

export default async function BlogsPage() {
  const posts = await getPosts(); // published only, newest first
  const schema = createPageSchema({
    type: "Blog",
    path: "/blogs",
    name: `${title} | medhaup`,
    description,
    breadcrumbs: [
      { name: "Home", path: "/" },
      { name: "Blog", path: "/blogs" },
    ],
    mainEntity: {
      "@type": "ItemList",
      numberOfItems: posts.length,
      itemListElement: posts.map((post, index) => ({
        "@type": "ListItem",
        position: index + 1,
        url: absoluteUrl(`/blogs/${post.slug}`),
        name: post.title,
      })),
    },
  });

  if (posts.length === 0) {
    return (
      <>
        <ComingSoon
          empty
          title="Blog"
          message="No articles are currently published. Explore our course pages for preparation information."
        />
      </>
    );
  }

  return (
    <main>
      <JsonLd data={schema} />
      <BlogsContent posts={posts} />
    </main>
  );
}
