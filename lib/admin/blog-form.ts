export type BlogRow = {
  id: string;
  title: string;
  slug: string;
  content: string;
  excerpt?: string;
  cover?: string | null;
  date: string;
  read_mins?: number;
  tags?: string[];
  author_name?: string;
  author_url?: string;
  reviewer_name?: string;
  reviewer_url?: string;
  reviewed_date?: string;
  language?: string;
  published: boolean;
};

export type BlogForm = {
  title: string;
  slug: string;
  content: string;
  excerpt: string;
  cover: string;
  date: string;
  read_mins: string;
  tags: string;
  author_name: string;
  author_url: string;
  reviewer_name: string;
  reviewer_url: string;
  reviewed_date: string;
  language: string;
};

export function slugifyBlogTitle(title: string): string {
  return title
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/[\s-]+/g, "-")
    .replace(/^-|-$/g, "");
}

export function blogRowToForm(row?: BlogRow): BlogForm {
  const now = new Date();
  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
  return {
    title: row?.title ?? "",
    slug: row?.slug ?? "",
    content: Array.isArray(row?.content)
      ? row.content.join("\n\n")
      : (row?.content ?? ""),
    excerpt: row?.excerpt ?? "",
    cover: row?.cover ?? "",
    date: row?.date ?? today,
    read_mins: row?.read_mins ? String(row.read_mins) : "",
    tags: row?.tags?.join(", ") ?? "",
    author_name: row?.author_name ?? "",
    author_url: row?.author_url ?? "",
    reviewer_name: row?.reviewer_name ?? "",
    reviewer_url: row?.reviewer_url ?? "",
    reviewed_date: row?.reviewed_date ?? "",
    language: row?.language || "Auto-detect",
  };
}

export function blogFormPayload(form: BlogForm, published: boolean) {
  const slug = form.slug.trim() || slugifyBlogTitle(form.title);
  if (!form.title.trim())
    throw new Error("Add a title before saving your post.");
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) || slug.length > 160) {
    throw new Error(
      "Enter a URL slug using English letters, numbers and single hyphens. Bengali titles can keep their original language.",
    );
  }
  if (published && !form.content.trim())
    throw new Error("Write your article before publishing it.");
  const readMins = Number(form.read_mins || 0);
  if (!Number.isInteger(readMins) || readMins < 0)
    throw new Error(
      "Reading time must be a positive whole number, or blank for an automatic estimate.",
    );
  return {
    ...form,
    title: form.title.trim(),
    slug,
    cover: form.cover.trim() || null,
    date: form.date || null,
    read_mins: readMins,
    tags: [
      ...new Set(
        form.tags
          .split(",")
          .map((tag) => tag.trim())
          .filter(Boolean),
      ),
    ],
    published,
  };
}
