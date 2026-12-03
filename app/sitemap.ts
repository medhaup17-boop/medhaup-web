import type { MetadataRoute } from "next";
import { getDailyCA, getGallery, getPosts, hasPublishedContent } from "@/lib/data";
import { normalizeArticleDate } from "@/lib/article-content";
import { absoluteUrl } from "@/lib/seo";

export const revalidate = 3600;

// Unknown availability must not be confused with a confirmed empty collection.
const COLLECTIONS = {
  "/syllabus": ["syllabus_subjects", "syllabus_downloads"],
  "/pyq": ["pyqs"],
  "/resources": ["resources"],
  "/current-affairs": ["current_affairs_monthly", "current_affairs_daily"],
  "/blogs": ["blog_posts"],
  "/store": ["products"],
  "/gallery": ["gallery_items"],
  "/wall-of-success": ["success_photos"],
} as const;

function latestDate(values: (string | undefined)[]) {
  const timestamps = values
    .map((value) => normalizeArticleDate(value))
    .filter((value): value is string => Boolean(value))
    .map((value) => Date.parse(value))
    .filter(Number.isFinite);
  return timestamps.length ? new Date(Math.max(...timestamps)) : undefined;
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [posts, gallery, dailyCurrentAffairs, availability] = await Promise.all([
    getPosts(),
    getGallery(),
    getDailyCA(),
    Promise.all(Object.entries(COLLECTIONS).map(async ([path, tables]) => {
      const states = await Promise.all(tables.map((table) => hasPublishedContent(table)));
      return [path, !states.every((value) => value === false)] as const;
    })),
  ]);
  const indexable = new Map<string, boolean>(availability);

  const weeklyRoutes: [string, number][] = [
    ["/", 1],
    ["/course", 0.95],
    ["/rrb-nursing", 0.9],
    ["/norcet", 0.9],
    ["/jenpas-ug", 0.9],
    ["/jepbn", 0.9],
    ["/jemscn", 0.9],
    ["/anm", 0.9],
    ["/gnm", 0.9],
    ["/d-pharmacy", 0.9],
    ["/syllabus", 0.85],
    ["/pyq", 0.85],
    ["/resources", 0.8],
    ["/blogs", 0.75],
    ["/store", 0.7],
    ["/admission", 0.85],
  ];

  const staticRoutes: MetadataRoute.Sitemap = weeklyRoutes.map(([path, priority]) => ({
    url: absoluteUrl(path),
    changeFrequency: "weekly",
    priority,
    ...(["/", "/course"].includes(path) ? { images: [absoluteUrl("/arushi.png")] } : {}),
    ...(path === "/blogs" ? {
      lastModified: latestDate(posts.flatMap((post) => [post.updatedAt, post.date])),
    } : {}),
  }));
  staticRoutes.push(
    {
      url: absoluteUrl("/current-affairs"),
      lastModified: latestDate(dailyCurrentAffairs.map((item) => item.date)),
      changeFrequency: "daily",
      priority: 0.8,
    },
    {
      url: absoluteUrl("/gallery"),
      changeFrequency: "monthly",
      priority: 0.5,
      images: gallery.map((item) => absoluteUrl(item.src)),
    },
    { url: absoluteUrl("/wall-of-success"), changeFrequency: "monthly", priority: 0.8 },
    { url: absoluteUrl("/about"), changeFrequency: "monthly", priority: 0.5, images: [absoluteUrl("/arushi.png")] },
    { url: absoluteUrl("/contact"), changeFrequency: "monthly", priority: 0.5 },
  );

  const blogRoutes: MetadataRoute.Sitemap = posts.map((post) => ({
    url: absoluteUrl(`/blogs/${post.slug}`),
    lastModified: latestDate([post.updatedAt, post.date]),
    changeFrequency: "monthly",
    priority: 0.65,
    ...(post.cover ? { images: [absoluteUrl(post.cover)] } : {}),
  }));

  return [
    ...staticRoutes.filter((route) => indexable.get(new URL(route.url).pathname) !== false),
    ...blogRoutes,
  ];
}
