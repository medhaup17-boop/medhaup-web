"use client";

import {
  useCallback,
  useDeferredValue,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  ArrowLeft,
  ArrowUpRight,
  Check,
  FileText,
  ImagePlus,
  Loader2,
  Pencil,
  Plus,
  Search,
  Trash2,
  UploadCloud,
} from "lucide-react";
import BlogImage from "@/components/ui/BlogImage";
import MarkdownContent from "@/components/ui/MarkdownContent";
import {
  getArticleExcerpt,
  getArticlePublishingWarnings,
  getArticleReadMins,
  resolveArticleLanguage,
} from "@/lib/article-content";
import { adminRequest, collectionPath, uploadAsset } from "./api";
import {
  blogFormPayload,
  blogRowToForm,
  slugifyBlogTitle,
  type BlogForm,
  type BlogRow,
} from "./blog-form";
import {
  BLOG_IMAGE_ACCEPT,
  normalizeBlogImageUrl,
  validateBlogImageFile,
} from "./markdown-editing";
import MarkdownEditor from "./MarkdownEditor";
import { useCollectionRows } from "./useCollectionRows";

const inputClass =
  "mt-1.5 w-full rounded-xl border border-navy/15 bg-white px-3 py-2.5 text-sm text-navy outline-none transition focus:border-orange focus:ring-2 focus:ring-orange/15 disabled:opacity-60";
const secondaryButton =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-navy/15 bg-white px-4 py-2 text-sm font-semibold text-navy hover:bg-cream disabled:cursor-not-allowed disabled:opacity-50";
const primaryButton =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-orange px-4 py-2 text-sm font-semibold text-white hover:bg-orange-dark disabled:cursor-not-allowed disabled:opacity-50";

function Field({
  label,
  help,
  children,
}: {
  label: string;
  help?: string;
  children: ReactNode;
}) {
  return (
    <label className="block text-sm font-medium text-navy">
      {label}
      {children}
      {help && (
        <span className="mt-1.5 block text-xs font-normal leading-relaxed text-navy/55">
          {help}
        </span>
      )}
    </label>
  );
}

function Section({
  title,
  children,
  open = true,
}: {
  title: string;
  children: ReactNode;
  open?: boolean;
}) {
  return (
    <details
      open={open}
      className="rounded-2xl border border-navy/10 bg-white p-5"
    >
      <summary className="cursor-pointer font-heading text-sm font-bold text-navy">
        {title}
      </summary>
      <div className="mt-4 space-y-4">{children}</div>
    </details>
  );
}

function Status({ published }: { published: boolean }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold ${published ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-800"}`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${published ? "bg-emerald-500" : "bg-amber-500"}`}
      />
      {published ? "Published" : "Draft"}
    </span>
  );
}

export default function BlogManager() {
  const [editing, setEditing] = useState<BlogRow | "new" | null>(null);
  const [form, setForm] = useState<BlogForm>(() => blogRowToForm());
  const [savedForm, setSavedForm] = useState("");
  const [saving, setSaving] = useState(false);
  const [coverUploading, setCoverUploading] = useState(false);
  const [inlineUploading, setInlineUploading] = useState(false);
  const [preview, setPreview] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [warning, setWarning] = useState("");
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all");
  const mutationPending = useRef(false);
  const inlinePending = useRef(false);
  const coverInput = useRef<HTMLInputElement>(null);
  const titleInput = useRef<HTMLInputElement>(null);
  const {
    rows,
    page,
    hasMore,
    loading,
    goToPage,
    insertRow,
    replaceRow,
    removeRow,
  } = useCollectionRows<BlogRow>("blogs", 10, setError);
  const busy = saving || coverUploading || inlineUploading;
  const dirty = editing !== null && JSON.stringify(form) !== savedForm;
  const published = editing !== null && editing !== "new" && editing.published;
  const slug = form.slug.trim() || slugifyBlogTitle(form.title);
  const previewContent = useDeferredValue(form.content);
  const warnings = useMemo(() => getArticlePublishingWarnings(previewContent), [previewContent]);
  const excerpt = useMemo(() => getArticleExcerpt(previewContent, form.excerpt), [previewContent, form.excerpt]);
  const language = useMemo(() => resolveArticleLanguage(form.language, previewContent), [form.language, previewContent]);
  const autoReadMins = useMemo(() => getArticleReadMins(previewContent), [previewContent]);
  const previewReadMins = Number(form.read_mins) > 0 ? Number(form.read_mins) : autoReadMins;

  const set = (field: keyof BlogForm, value: string) => {
    setForm((current) => ({ ...current, [field]: value }));
    setNotice("");
  };

  const uploadStateChanged = useCallback((uploading: boolean) => {
    inlinePending.current = uploading;
    setInlineUploading(uploading);
  }, []);

  useEffect(() => {
    if (editing === null || (!dirty && !busy)) return;
    const beforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    const beforeNavigate = (event: MouseEvent) => {
      const target =
        event.target instanceof Element
          ? event.target.closest<HTMLAnchorElement>("a[href]")
          : null;
      if (
        !target ||
        target.target === "_blank" ||
        target.hasAttribute("download") ||
        event.ctrlKey ||
        event.metaKey ||
        event.shiftKey ||
        event.button !== 0
      )
        return;
      const destination = new URL(target.href, window.location.href);
      if (
        destination.pathname === window.location.pathname &&
        destination.search === window.location.search
      )
        return;
      if (
        busy ||
        !window.confirm("Leave this post and discard your unsaved changes?")
      ) {
        event.preventDefault();
        event.stopPropagation();
      }
    };
    window.addEventListener("beforeunload", beforeUnload);
    document.addEventListener("click", beforeNavigate, true);
    return () => {
      window.removeEventListener("beforeunload", beforeUnload);
      document.removeEventListener("click", beforeNavigate, true);
    };
  }, [editing, dirty, busy]);

  const open = (row?: BlogRow) => {
    if (mutationPending.current || loading) return;
    const next = blogRowToForm(row);
    setForm(next);
    setSavedForm(JSON.stringify(next));
    setEditing(row ?? "new");
    setPreview(false);
    setError("");
    setNotice("");
    setWarning("");
    window.scrollTo({ top: 0 });
    requestAnimationFrame(() => titleInput.current?.focus());
  };

  const close = () => {
    if (
      busy ||
      (dirty &&
        !window.confirm("Discard your unsaved changes and return to posts?"))
    )
      return;
    setEditing(null);
    setError("");
    setNotice("");
    setWarning("");
  };

  const save = async (makePublic: boolean) => {
    if (mutationPending.current || inlinePending.current || editing === null)
      return;
    setError("");
    setNotice("");
    let payload;
    try {
      payload = blogFormPayload(form, makePublic);
    } catch (failure) {
      setError(
        failure instanceof Error ? failure.message : "Check the post details.",
      );
      return;
    }
    mutationPending.current = true;
    setSaving(true);
    try {
      const result = await adminRequest<{ row: BlogRow; warning?: string }>(
        collectionPath("blogs", editing === "new" ? undefined : editing.id),
        {
          method: editing === "new" ? "POST" : "PATCH",
          body: JSON.stringify(payload),
        },
      );
      if (editing === "new") insertRow(result.row);
      else replaceRow(result.row);
      const confirmed = blogRowToForm(result.row);
      setForm(confirmed);
      setSavedForm(JSON.stringify(confirmed));
      setEditing(result.row);
      setWarning(result.warning ?? "");
      setNotice(
        makePublic
          ? "Post saved and published."
          : "Draft saved. Only admins can see it.",
      );
    } catch (failure) {
      setError(
        failure instanceof Error
          ? failure.message
          : "Could not save your post. Your edits are still here.",
      );
    } finally {
      mutationPending.current = false;
      setSaving(false);
    }
  };

  const uploadCover = async (file?: File) => {
    if (!file || mutationPending.current || inlinePending.current) return;
    setError("");
    try {
      validateBlogImageFile(file);
    } catch (failure) {
      setError(
        failure instanceof Error ? failure.message : "Choose a valid image.",
      );
      return;
    }
    mutationPending.current = true;
    setCoverUploading(true);
    try {
      const asset = await uploadAsset("blogs", "cover", file);
      set("cover", asset.url);
      setNotice("Cover uploaded. Save the post to keep it.");
    } catch (failure) {
      setError(
        failure instanceof Error
          ? failure.message
          : "Cover upload failed. Please try again.",
      );
    } finally {
      mutationPending.current = false;
      setCoverUploading(false);
    }
  };

  const remove = async (row: BlogRow) => {
    if (
      mutationPending.current ||
      !window.confirm(
        `Delete “${row.title}” and its unused uploaded images? This cannot be undone.`,
      )
    )
      return;
    mutationPending.current = true;
    setSaving(true);
    setError("");
    try {
      const result = await adminRequest<{ warning?: string }>(
        collectionPath("blogs", row.id),
        { method: "DELETE" },
      );
      removeRow(row.id);
      setWarning(result.warning ?? "");
      setNotice("Post deleted.");
    } catch (failure) {
      setError(
        failure instanceof Error
          ? failure.message
          : "Could not delete this post.",
      );
    } finally {
      mutationPending.current = false;
      setSaving(false);
    }
  };

  const alerts = (
    <div aria-live="polite" className="space-y-2">
      {error && (
        <p
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700"
        >
          {error}
        </p>
      )}
      {notice && (
        <p
          role="status"
          className="flex items-center gap-2 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800"
        >
          <Check size={16} />
          {notice}
        </p>
      )}
      {warning && (
        <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-900">
          {warning}
        </p>
      )}
    </div>
  );

  if (editing === null) {
    const shown = rows.filter(
      (row) =>
        (filter === "all" || row.published === (filter === "published")) &&
        `${row.title} ${row.slug} ${row.tags?.join(" ") ?? ""}`
          .toLowerCase()
          .includes(query.toLowerCase()),
    );
    return (
      <div className="mx-auto max-w-7xl space-y-6">
        <header className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="mb-1 text-xs font-bold uppercase tracking-[0.18em] text-orange">
              Content studio
            </p>
            <h1 className="font-heading text-3xl font-extrabold text-navy">
              Blog posts
            </h1>
            <p className="mt-2 text-sm text-navy/60">
              Write, preview, and publish articles for your students.
            </p>
          </div>
          <button
            type="button"
            onClick={() => open()}
            disabled={loading || busy}
            className={primaryButton}
          >
            <Plus size={17} />
            New post
          </button>
        </header>
        {alerts}
        <section
          aria-label="Blog posts"
          className="overflow-hidden rounded-2xl border border-navy/10 bg-white shadow-sm"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-navy/10 p-4">
            <div className="flex gap-1" aria-label="Filter posts on this page">
              {[
                ["all", "All posts"],
                ["draft", "Drafts"],
                ["published", "Published"],
              ].map(([value, label]) => (
                <button
                  type="button"
                  key={value}
                  aria-pressed={filter === value}
                  onClick={() => setFilter(value)}
                  className={`min-h-10 rounded-lg px-3 text-xs font-semibold ${filter === value ? "bg-navy text-white" : "text-navy/60 hover:bg-cream"}`}
                >
                  {label}
                </button>
              ))}
            </div>
            <label className="flex items-center gap-2 rounded-xl border border-navy/15 px-3">
              <Search size={16} className="text-navy/40" />
              <input
                aria-label="Search posts on this page"
                placeholder="Search this page…"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                className="min-h-10 w-44 bg-transparent text-sm outline-none"
              />
            </label>
          </div>
          {loading ? (
            <div className="flex items-center justify-center gap-2 p-16 text-sm text-navy/55">
              <Loader2 size={20} className="animate-spin" />
              Loading posts…
            </div>
          ) : shown.length === 0 ? (
            <div className="px-6 py-16 text-center">
              <FileText size={32} className="mx-auto mb-4 text-orange/60" />
              <h2 className="font-heading text-lg font-bold text-navy">
                {rows.length
                  ? "No matching posts on this page"
                  : "Your next article starts here"}
              </h2>
              <p className="mt-2 text-sm text-navy/55">
                {rows.length
                  ? "Change the filter or browse another page."
                  : "Create a draft, add your images, and make it yours."}
              </p>
              {!rows.length && (
                <button
                  type="button"
                  onClick={() => open()}
                  className={`${primaryButton} mt-5`}
                >
                  Write your first post
                </button>
              )}
            </div>
          ) : (
            <div className="divide-y divide-navy/8">
              {shown.map((row) => (
                <article
                  key={row.id}
                  className="flex items-start gap-4 p-4 sm:items-center sm:p-5"
                >
                  <div className="relative hidden h-20 w-28 shrink-0 overflow-hidden rounded-xl bg-cream sm:block">
                    {row.cover ? (
                      <BlogImage
                        src={row.cover}
                        alt={row.title}
                        fill
                        imageClassName="object-cover"
                      />
                    ) : (
                      <FileText
                        className="m-auto h-full text-navy/20"
                        size={26}
                      />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="mb-2 flex flex-wrap items-center gap-3">
                      <Status published={row.published} />
                      <span className="text-xs text-navy/50">
                        {row.date}
                        {row.read_mins ? ` · ${row.read_mins} min read` : ""}
                      </span>
                    </div>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => open(row)}
                      className="text-left font-heading text-base font-bold text-navy hover:text-orange [overflow-wrap:anywhere]"
                    >
                      {row.title}
                    </button>
                    <p className="mt-1 truncate text-xs text-navy/45">
                      /blogs/{row.slug}
                    </p>
                  </div>
                  <div className="flex shrink-0 flex-col gap-1 sm:flex-row">
                    <button
                      type="button"
                      aria-label={`Edit ${row.title}`}
                      title="Edit post"
                      disabled={busy}
                      onClick={() => open(row)}
                      className="grid h-10 w-10 place-items-center rounded-lg text-navy/65 hover:bg-cream disabled:opacity-40"
                    >
                      <Pencil size={17} />
                    </button>
                    {row.published && (
                      <a
                        href={`/blogs/${row.slug}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`View ${row.title}`}
                        title="View published post"
                        className="grid h-10 w-10 place-items-center rounded-lg text-navy/65 hover:bg-cream"
                      >
                        <ArrowUpRight size={19} />
                      </a>
                    )}
                    <button
                      type="button"
                      aria-label={`Delete ${row.title}`}
                      title="Delete post"
                      disabled={busy}
                      onClick={() => void remove(row)}
                      className="grid h-10 w-10 place-items-center rounded-lg text-navy/40 hover:bg-red-50 hover:text-red-600 disabled:opacity-40"
                    >
                      <Trash2 size={17} />
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
          <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-navy/10 px-5 py-4">
            <p className="text-xs text-navy/50">
              Page {page + 1} · {shown.length} of {rows.length} posts on this
              page
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                className={secondaryButton}
                disabled={page === 0 || loading || busy}
                onClick={() => goToPage(page - 1)}
              >
                Previous
              </button>
              <button
                type="button"
                className={secondaryButton}
                disabled={!hasMore || loading || busy}
                onClick={() => goToPage(page + 1)}
              >
                Next
              </button>
            </div>
          </footer>
        </section>
      </div>
    );
  }

  return (
    <div
      className="mx-auto max-w-[1500px] space-y-5"
      onKeyDown={(event) => {
        if (
          (event.ctrlKey || event.metaKey) &&
          event.key.toLowerCase() === "s"
        ) {
          event.preventDefault();
          void save(published);
        }
      }}
    >
      <header className="sticky top-16 z-20 flex flex-wrap items-center justify-between gap-4 bg-cream/95 py-3 backdrop-blur lg:top-0">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={close}
            disabled={busy}
            className="grid h-11 w-11 place-items-center rounded-xl border border-navy/10 bg-white text-navy disabled:opacity-40"
            aria-label="Back to posts"
          >
            <ArrowLeft size={19} />
          </button>
          <div>
            <h1 className="font-heading text-xl font-bold text-navy">
              {editing === "new" ? "New post" : "Edit post"}
            </h1>
            <div className="mt-1 flex flex-wrap items-center gap-2">
              <Status published={published} />
              <span className="text-xs text-navy/50" role="status">
                {busy
                  ? saving
                    ? "Saving…"
                    : "Uploading image…"
                  : dirty
                    ? "Unsaved changes"
                    : editing === "new"
                      ? "Not saved yet"
                      : "All changes saved"}
              </span>
            </div>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setPreview(!preview)}
            disabled={busy}
            className={secondaryButton}
          >
            {preview ? "Back to editor" : "Preview article"}
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => void save(published)}
            className={published ? primaryButton : secondaryButton}
          >
            {saving && <Loader2 size={16} className="animate-spin" />}
            {published ? "Save changes" : "Save draft"}
          </button>
          {!published && (
            <button
              type="button"
              disabled={busy}
              onClick={() => void save(true)}
              className={primaryButton}
            >
              Publish
            </button>
          )}
        </div>
      </header>
      {alerts}
      {preview && (
        <section className="rounded-2xl border border-navy/10 bg-white p-5 sm:p-10">
          <p className="mb-8 border-b border-navy/10 pb-4 text-xs font-semibold uppercase tracking-wider text-navy/45">
            Article preview · Unsaved edits are visible only here
          </p>
          <article
            lang={typeof language === "string" ? language : undefined}
            className="mx-auto max-w-3xl"
          >
            <div className="mb-4 flex flex-wrap gap-2">
              {form.tags
                .split(",")
                .map((tag) => tag.trim())
                .filter(Boolean)
                .map((tag, index) => (
                  <span
                    key={`${tag}-${index}`}
                    className="rounded-full bg-orange/10 px-3 py-1 text-xs font-semibold text-orange"
                  >
                    {tag}
                  </span>
                ))}
            </div>
            <h2 className="font-heading text-3xl font-extrabold leading-tight text-navy sm:text-4xl [overflow-wrap:anywhere]">
              {form.title || "Your article title"}
            </h2>
            <p className="mt-4 text-sm text-navy/55">
              {form.author_name ? `By ${form.author_name} · ` : ""}
              {form.date} ·{" "}
              {previewReadMins} min
              read
            </p>
            {excerpt && (
              <p className="mt-6 text-lg leading-relaxed text-navy/65">
                {excerpt}
              </p>
            )}
            {form.cover && (
              <BlogImage
                src={form.cover}
                alt={form.title || "Article cover"}
                className="mt-8"
                imageClassName="max-h-[480px] rounded-2xl object-cover"
              />
            )}
            {form.content.trim() ? (
              <div className="mt-10">
                <MarkdownContent content={previewContent} />
              </div>
            ) : (
              <p className="mt-10 text-navy/40">
                Your article will appear here as you write.
              </p>
            )}
          </article>
        </section>
      )}
        <div className={preview ? "hidden" : "grid min-w-0 items-start gap-6 xl:grid-cols-[minmax(0,1fr)_300px]"}>
          <div className="min-w-0 space-y-5">
            <div className="rounded-2xl border border-navy/10 bg-white p-5 sm:p-6">
              <label
                htmlFor="blog-title"
                className="text-xs font-bold uppercase tracking-wider text-navy/45"
              >
                Post title
              </label>
              <input
                ref={titleInput}
                id="blog-title"
                value={form.title}
                disabled={busy}
                maxLength={2048}
                placeholder="Give your story a title…"
                onChange={(event) => set("title", event.target.value)}
                className="mt-3 w-full bg-transparent font-heading text-2xl font-bold text-navy outline-none placeholder:text-navy/25 sm:text-3xl"
              />
              <p className="mt-3 truncate text-xs text-navy/40">
                /blogs/{slug || "your-post-slug"}
              </p>
            </div>
            <MarkdownEditor
              content={form.content}
              onChange={(value) => set("content", value)}
              disabled={saving || coverUploading}
              onUploadStateChange={uploadStateChanged}
            />
            {warnings.length > 0 && (
              <div className="rounded-2xl border border-amber-200/70 bg-amber-50 p-5">
                <h2 className="text-sm font-semibold text-amber-900">
                  Before publishing
                </h2>
                <ul className="mt-2 list-disc space-y-2 pl-5 text-sm leading-relaxed text-amber-900/80">
                  {warnings.map((message) => (
                    <li key={message}>{message}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
          <fieldset disabled={busy} className="min-w-0 space-y-4">
            <Section title="Publishing">
              <Field
                label="URL slug"
                help="Use English letters, numbers and hyphens. Leave blank to generate from an English title."
              >
                <input
                  value={form.slug}
                  onChange={(event) => set("slug", event.target.value)}
                  placeholder={slug || "your-post-slug"}
                  className={inputClass}
                  maxLength={160}
                />
              </Field>
              {published && (
                <p className="rounded-lg bg-amber-50 p-3 text-xs leading-relaxed text-amber-900">
                  Saving updates the live article immediately. Keep its URL slug
                  stable to preserve existing links.
                </p>
              )}
              <Field
                label="Publication date"
                help="This is a display date. Publish makes the post live immediately; it does not schedule it."
              >
                <input
                  type="date"
                  value={form.date}
                  onChange={(event) => set("date", event.target.value)}
                  className={inputClass}
                />
              </Field>
              <Field label="Article language">
                <select
                  value={form.language}
                  onChange={(event) => set("language", event.target.value)}
                  className={inputClass}
                >
                  {[
                    "Auto-detect",
                    "English",
                    "Bengali",
                    "Bengali + English",
                  ].map((value) => (
                    <option key={value}>{value}</option>
                  ))}
                </select>
              </Field>
              {published && (
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <a
                    href={`/blogs/${editing.slug}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-orange"
                  >
                    View live post <ArrowUpRight size={15} />
                  </a>
                  <button
                    type="button"
                    onClick={() => void save(false)}
                    className="min-h-10 text-xs font-semibold text-navy/60 hover:text-navy"
                  >
                    Move to draft
                  </button>
                </div>
              )}
            </Section>
            <Section title="Cover image">
              <div
                onDragOver={(event) => {
                  event.preventDefault();
                }}
                onDrop={(event) => {
                  event.preventDefault();
                  if (!busy) void uploadCover(event.dataTransfer.files[0]);
                }}
                className="rounded-xl border-2 border-dashed border-navy/15 bg-cream/50 p-3"
              >
                {form.cover ? (
                  <div className="relative aspect-[16/10] overflow-hidden rounded-lg">
                    <BlogImage
                      src={form.cover}
                      alt={form.title || "Article cover"}
                      fill
                      imageClassName="object-cover"
                    />
                  </div>
                ) : (
                  <div className="flex flex-col items-center gap-2 py-5 text-center text-navy/45">
                    <ImagePlus size={28} />
                    <p className="text-xs">Drop a cover image here</p>
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => coverInput.current?.click()}
                  className={`${secondaryButton} mt-3 w-full`}
                >
                  {coverUploading ? (
                    <Loader2 size={16} className="animate-spin" />
                  ) : (
                    <UploadCloud size={16} />
                  )}
                  {form.cover ? "Replace image" : "Upload image"}
                </button>
                <input
                  ref={coverInput}
                  type="file"
                  accept={BLOG_IMAGE_ACCEPT}
                  className="hidden"
                  aria-label="Upload cover image"
                  onChange={(event) => {
                    void uploadCover(event.target.files?.[0]);
                    event.target.value = "";
                  }}
                />
                <p className="mt-2 text-center text-[11px] text-navy/50">
                  JPEG, PNG, WebP or GIF · Up to 8 MB
                </p>
              </div>
              <Field
                label="Or use an image URL"
                help="Use a public HTTPS image URL or a local image path."
              >
                <input
                  type="text"
                  value={form.cover}
                  onChange={(event) => set("cover", event.target.value)}
                  onBlur={() => {
                    if (!form.cover.trim()) return;
                    try {
                      normalizeBlogImageUrl(form.cover);
                    } catch (failure) {
                      setError(
                        failure instanceof Error
                          ? failure.message
                          : "Invalid image URL.",
                      );
                    }
                  }}
                  className={inputClass}
                  placeholder="https://…"
                />
              </Field>
              {form.cover && (
                <button
                  type="button"
                  onClick={() => set("cover", "")}
                  className="min-h-10 text-xs font-semibold text-red-600"
                >
                  Remove cover image
                </button>
              )}
            </Section>
            <Section title="Summary & discovery">
              <Field
                label="Search summary"
                help="Used in search results and post cards. Leave blank to generate a summary when saving."
              >
                <textarea
                  value={form.excerpt}
                  onChange={(event) => set("excerpt", event.target.value)}
                  rows={4}
                  className={`${inputClass} resize-y`}
                  placeholder={excerpt || "A short introduction to your post…"}
                />
                <span className="mt-1 block text-right text-[11px] font-normal text-navy/45">
                  {form.excerpt.length} characters · aim for 150–160
                </span>
              </Field>
              <Field
                label="Tags"
                help="Separate with commas, for example: Strategy, Exam updates"
              >
                <input
                  value={form.tags}
                  onChange={(event) => set("tags", event.target.value)}
                  className={inputClass}
                  placeholder="Add topics…"
                />
              </Field>
              <Field
                label="Reading time (minutes)"
                help="Leave blank or enter 0 to calculate from the article when saving."
              >
                <input
                  type="number"
                  min="0"
                  step="1"
                  value={form.read_mins}
                  onChange={(event) => set("read_mins", event.target.value)}
                  className={inputClass}
                  placeholder={`Auto · ${autoReadMins} min`}
                />
              </Field>
            </Section>
            <Section title="Author & review" open={false}>
              <Field label="Author name">
                <input
                  value={form.author_name}
                  onChange={(event) => set("author_name", event.target.value)}
                  className={inputClass}
                />
              </Field>
              <Field label="Author profile URL">
                <input
                  type="url"
                  value={form.author_url}
                  onChange={(event) => set("author_url", event.target.value)}
                  className={inputClass}
                  placeholder="https://…"
                />
              </Field>
              <Field
                label="Reviewer name"
                help="Only name someone who checked this article."
              >
                <input
                  value={form.reviewer_name}
                  onChange={(event) => set("reviewer_name", event.target.value)}
                  className={inputClass}
                />
              </Field>
              <Field label="Reviewer profile URL">
                <input
                  type="url"
                  value={form.reviewer_url}
                  onChange={(event) => set("reviewer_url", event.target.value)}
                  className={inputClass}
                  placeholder="https://…"
                />
              </Field>
              <Field label="Last reviewed date">
                <input
                  type="date"
                  value={form.reviewed_date}
                  onChange={(event) => set("reviewed_date", event.target.value)}
                  className={inputClass}
                />
              </Field>
            </Section>
          </fieldset>
        </div>
    </div>
  );
}
