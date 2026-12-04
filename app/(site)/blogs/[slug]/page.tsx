import type { Metadata } from "next";
import Link from "next/link";
import BlogImage from "@/components/ui/BlogImage";
import { notFound } from "next/navigation";
import { ArrowLeft, Clock, MessageCircle } from "lucide-react";
import { getPostBySlug, getPosts, getSiteSettings } from "@/lib/data";
import { waChatUrl } from "@/lib/settings";
import MarkdownContent from "@/components/ui/MarkdownContent";
import { formatDate } from "@/lib/utils";
import JsonLd from "@/components/seo/JsonLd";
import {
  getArticleExcerpt,
  getArticleModifiedDate,
  getArticlePerson,
  getArticleReadMins,
  normalizeArticleDate,
  resolveArticleLanguage,
} from "@/lib/article-content";
import {
  absoluteUrl,
  createPageMetadata,
  createPageSchema,
  SITE_URL,
} from "@/lib/seo";

export const revalidate = 60;

type Props = { params: Promise<{ slug: string }> };

export async function generateStaticParams() {
  const posts = await getPosts();
  return posts.map((post) => ({ slug: post.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const post = await getPostBySlug(slug);
  if (!post) {
    return {
      title: "Article not found",
      robots: { index: false, follow: false },
    };
  }

  const language = resolveArticleLanguage(post.language, post.content);
  const primaryLanguage = Array.isArray(language) ? language[0] : language;
  const author = getArticlePerson(post.authorName, post.authorUrl);
  const metadata = createPageMetadata({
    title: post.title,
    description: getArticleExcerpt(post.content, post.excerpt),
    path: `/blogs/${slug}`,
    keywords: post.tags,
    image: `/blogs/${slug}/opengraph-image`,
    imageAlt: post.title,
    type: "article",
    publishedTime: normalizeArticleDate(post.date),
    modifiedTime: getArticleModifiedDate(post.date, post.updatedAt),
    tags: post.tags,
  });
  return {
    ...metadata,
    authors: author ? [{ name: author.name, ...(author.url ? { url: author.url } : {}) }] : null,
    openGraph: {
      ...metadata.openGraph,
      type: "article",
      locale: primaryLanguage.replace("-", "_"),
      alternateLocale: Array.isArray(language) ? language.slice(1).map((value) => value.replace("-", "_")) : [],
      authors: author ? [author.url ?? author.name] : [],
    },
  };
}

export default async function BlogPostPage({ params }: Props) {
  const { slug } = await params;
  const [post, settings] = await Promise.all([
    getPostBySlug(slug),
    getSiteSettings(),
  ]);
  if (!post) notFound();
  const articleUrl = absoluteUrl(`/blogs/${slug}`);
  const excerpt = getArticleExcerpt(post.content, post.excerpt);
  const readMins = getArticleReadMins(post.content, post.readMins);
  const publishedDate = normalizeArticleDate(post.date);
  const modifiedDate = getArticleModifiedDate(post.date, post.updatedAt);
  const author = getArticlePerson(post.authorName, post.authorUrl);
  const reviewer = getArticlePerson(post.reviewerName, post.reviewerUrl);
  const reviewedDate = reviewer ? normalizeArticleDate(post.reviewedDate) : undefined;
  const language = resolveArticleLanguage(post.language, post.content);
  const schema = createPageSchema({
    path: `/blogs/${slug}`,
    name: `${post.title} | medhaup`,
    description: excerpt,
    datePublished: publishedDate,
    dateModified: modifiedDate,
    inLanguage: language,
    image: `/blogs/${slug}/opengraph-image`,
    breadcrumbs: [
      { name: "Home", path: "/" },
      { name: "Blog", path: "/blogs" },
      { name: post.title, path: `/blogs/${slug}` },
    ],
    mainEntity: { "@id": `${articleUrl}#article` },
    extraEntities: [
      {
        "@type": "BlogPosting",
        "@id": `${articleUrl}#article`,
        mainEntityOfPage: { "@id": `${articleUrl}#webpage` },
        url: articleUrl,
        headline: post.title,
        description: excerpt,
        image: absoluteUrl(`/blogs/${slug}/opengraph-image`),
        ...(publishedDate ? { datePublished: publishedDate } : {}),
        ...(modifiedDate ? { dateModified: modifiedDate } : {}),
        ...(author ? { author } : {}),
        publisher: { "@id": `${SITE_URL}/#organization` },
        articleSection: post.tags,
        keywords: post.tags.join(", "),
        inLanguage: language,
        isAccessibleForFree: true,
      },
    ],
  });
  // Schema.org review properties describe WebPage, not BlogPosting.
  const webPage = schema["@graph"].find((entity) => entity["@id"] === `${articleUrl}#webpage`);
  if (webPage && reviewer) {
    webPage.reviewedBy = reviewer;
    if (reviewedDate) webPage.lastReviewed = reviewedDate;
  }

  return (
    <main>
      <JsonLd data={schema} />
      <article lang={typeof language === "string" ? language : undefined} className="bg-cream pt-32 pb-16 sm:pt-40 sm:pb-24">
        <div className="mx-auto max-w-3xl px-4 sm:px-6">
          <Link
            href="/blogs"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-navy/60 transition-colors hover:text-orange"
          >
            <ArrowLeft size={15} /> All articles
          </Link>

          {post.tags.length > 0 && (
            <div className="mt-6 flex flex-wrap gap-2">
              {post.tags.map((t) => (
                <span
                  key={t}
                  className="rounded-full bg-orange/10 px-2.5 py-1 text-[11px] font-semibold text-orange"
                >
                  {t}
                </span>
              ))}
            </div>
          )}

          <h1 className="font-heading mt-4 text-3xl font-extrabold leading-tight tracking-tight text-navy sm:text-4xl">
            {post.title}
          </h1>

          <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-navy/55">
            {publishedDate && <span>Published <time dateTime={publishedDate}>{formatDate(publishedDate)}</time></span>}
            {modifiedDate && formatDate(modifiedDate) !== formatDate(publishedDate ?? "") && (
              <span>Updated <time dateTime={modifiedDate}>{formatDate(modifiedDate)}</time></span>
            )}
            {readMins > 0 && <span className="flex items-center gap-1"><Clock size={14} /> {readMins} min read</span>}
          </div>

          {(author || reviewer) && (
            <div className="mt-3 space-y-1 text-sm text-navy/65">
              {author && <p>By {author.url ? <a href={author.url} className="font-semibold underline underline-offset-2">{author.name}</a> : <span className="font-semibold">{author.name}</span>}</p>}
              {reviewer && <p>Reviewed by {reviewer.url ? <a href={reviewer.url} className="font-semibold underline underline-offset-2">{reviewer.name}</a> : <span className="font-semibold">{reviewer.name}</span>}{reviewedDate && <> · <time dateTime={reviewedDate}>{formatDate(reviewedDate)}</time></>}</p>}
            </div>
          )}

          {excerpt && <p className="mt-6 text-lg leading-relaxed text-navy/70">{excerpt}</p>}

          {post.cover && (
            <div className="relative mt-8 aspect-[16/9] overflow-hidden rounded-2xl border border-navy/10 shadow-lg">
              <BlogImage
                src={post.cover}
                alt={post.title}
                fill
                sizes="(max-width: 768px) 100vw, 768px"
                imageClassName="object-cover"
                priority
              />
            </div>
          )}

          <div className="mt-10">
            <MarkdownContent content={post.content} />
          </div>

          {/* CTA */}
          <div className="mt-12 rounded-2xl border border-navy/10 bg-white p-6 sm:p-8">
            <h2 className="font-heading text-xl font-bold text-navy">
              Have a question about your preparation?
            </h2>
            <p className="mt-2 text-sm text-navy/65">
              Message us on WhatsApp — Bengali or English, we reply the same
              day.
            </p>

            
            <a  href={waChatUrl(settings)}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-5 inline-flex items-center gap-2 rounded-full bg-orange px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-orange-dark"
            >
              <MessageCircle size={16} /> Chat on WhatsApp
            </a>
          </div>
        </div>
      </article>
    </main>
  );
}
