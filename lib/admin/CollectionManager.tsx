"use client";

import { useEffect, useRef, useState } from "react";
import {
  Plus,
  Pencil,
  Trash2,
  Eye,
  EyeOff,
  Loader2,
  X,
  UploadCloud,
  Check,
} from "lucide-react";
import clsx from "clsx";
import { adminRequest, collectionPath, uploadAsset } from "@/lib/admin/api";
import type { Collection, Field } from "@/lib/admin/collections";
import { formatFileSize, validatePdfUpload } from "@/lib/admin/uploads";
import { useCollectionRows } from "@/lib/admin/useCollectionRows";
import MarkdownContent from "@/components/ui/MarkdownContent";
import {
  getArticleExcerpt,
  getArticlePublishingWarnings,
  getArticleReadMins,
  resolveArticleLanguage,
} from "@/lib/article-content";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Row = Record<string, any>;
type SavedRow = Row & { id: string };

export default function CollectionManager({
  collection,
}: {
  collection: Collection;
}) {
  const mutationPending = useRef(false);
  const [editing, setEditing] = useState<Row | "new" | null>(null);
  const [form, setForm] = useState<Row>({});
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [warning, setWarning] = useState("");

  const pageSize = collection.slug === "blogs" ? 10 : 50;
  const { rows, page, hasMore, loading, goToPage, removeRow, replaceRow, insertRow } =
    useCollectionRows<SavedRow>(collection.slug, pageSize, setError);

  useEffect(() => {
    if (editing === null) return;

    const previousOverflow = document.body.style.overflow;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !saving && uploading === null)
        setEditing(null);
    };

    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", closeOnEscape);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", closeOnEscape);
    };
  }, [editing, saving, uploading]);

  /* ---------- helpers ---------- */
  const openNew = () => {
    if (mutationPending.current || loading) return;
    const blank: Row = {};
    collection.fields.forEach((f) => {
      blank[f.name] =
        f.type === "boolean"
          ? false
          : f.type === "select"
            ? (f.options?.[0] ?? "")
            : "";
    });
    setForm(blank);
    setEditing("new");
    setError("");
  };

  const openEdit = (row: Row) => {
    if (mutationPending.current || loading) return;
    const values: Row = {};
    collection.fields.forEach((f) => {
      values[f.name] =
        f.type === "tags" && Array.isArray(row[f.name])
          ? row[f.name].join(", ")
          : (row[f.name] ?? "");
    });
    setForm(values);
    setEditing(row);
    setError("");
  };

  const set = (name: string, value: unknown) =>
    setForm((f) => ({ ...f, [name]: value }));

  const uploadFile = async (field: Field, file: File) => {
    if (mutationPending.current || !field.bucket) return;
    mutationPending.current = true;
    setError("");
    setUploading(field.name);
    try {
      const isPdf = field.accept === "application/pdf";
      if (isPdf) await validatePdfUpload(file);
      const asset = await uploadAsset(collection.slug, field.name, file);
      setForm((current) => ({
        ...current,
        [field.name]: asset.url,
        ...(field.fileSizeField
          ? { [field.fileSizeField]: formatFileSize(file.size) }
          : {}),
      }));
    } catch (uploadError) {
      setError(
        `Upload failed: ${uploadError instanceof Error ? uploadError.message : "Please try again."}`,
      );
    } finally {
      mutationPending.current = false;
      setUploading(null);
    }
  };

  const slugify = (s: string) =>
    s
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9\s-]/g, "")
      .replace(/\s+/g, "-")
      .replace(/-+/g, "-");

  const save = async () => {
    if (mutationPending.current || editing === null) return;
    setError("");
    // Auto-generate blog slug from title if left empty
    const working = { ...form };
    if (
      collection.fields.some((f) => f.name === "slug") &&
      !String(working.slug ?? "").trim() &&
      String(working.title ?? "").trim()
    ) {
      working.slug = slugify(String(working.title));
    }
    if (collection.slug === "blogs" && !String(working.slug ?? "").trim()) {
      setError("Enter a short URL slug using English letters, numbers and hyphens. Bengali article titles can keep their original language.");
      return;
    }
    for (const f of collection.fields) {
      if (
        f.required &&
        f.name !== "slug" &&
        !String(working[f.name] ?? "").trim()
      ) {
        setError(`"${f.label}" is required.`);
        return;
      }
    }
    mutationPending.current = true;
    setSaving(true);
    const payload: Row = {};
    collection.fields.forEach((f) => {
      let v = working[f.name];
      if (f.type === "number") v = v === "" || v === null ? null : Number(v);
      if (f.type === "tags")
        v = String(v)
          .split(",")
          .map((t: string) => t.trim())
          .filter(Boolean);
      if (v === "")
        v =
          f.type === "text" || f.type === "textarea" || f.type === "paragraphs"
            ? ""
            : null;
      payload[f.name] = v;
    });

    try {
      const result = await adminRequest<{ row: SavedRow; warning?: string }>(collectionPath(collection.slug, editing === "new" ? undefined : String(editing.id)), {
        method: editing === "new" ? "POST" : "PATCH",
        body: JSON.stringify(payload),
      });
      setWarning(result.warning ?? "");
      if (editing === "new") insertRow(result.row);
      else replaceRow(result.row);
      setEditing(null);
    } catch (error) {
      setError(error instanceof Error ? error.message : "Could not save this item.");
    } finally {
      mutationPending.current = false;
      setSaving(false);
    }
  };

  const togglePublish = async (row: Row) => {
    if (mutationPending.current) return;
    mutationPending.current = true;
    setError("");
    setSaving(true);
    try {
      const result = await adminRequest<{ row: SavedRow; warning?: string }>(collectionPath(collection.slug, String(row.id)), {
        method: "PATCH", body: JSON.stringify({ published: !row.published }),
      });
      setWarning(result.warning ?? "");
      replaceRow(result.row);
    } catch (error) {
      setError(error instanceof Error ? error.message : "Could not change publishing status.");
    } finally { mutationPending.current = false; setSaving(false); }
  };

  const remove = async (row: Row) => {
    if (mutationPending.current || !confirm(`Delete this ${collection.singular.toLowerCase()} and its unused uploaded files? This cannot be undone.`)) return;
    mutationPending.current = true;
    setError("");
    setSaving(true);
    try {
      const result = await adminRequest<{ warning?: string }>(collectionPath(collection.slug, String(row.id)), { method: "DELETE" });
      setWarning(result.warning ?? "");
      removeRow(String(row.id));
    } catch (error) {
      setError(error instanceof Error ? error.message : "Could not delete this item.");
    } finally { mutationPending.current = false; setSaving(false); }
  };

  /* ---------- render ---------- */
  return (
    <div>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="font-heading text-2xl font-extrabold text-navy">
            {collection.title}
          </h1>
          <p className="mt-1 text-sm text-navy/60">
            {collection.description ??
              "Unpublished items are hidden from the website. Zero published items = Coming Soon page."}
          </p>
        </div>
        <button
          onClick={openNew}
          disabled={loading || saving || uploading !== null}
          className="flex min-h-11 w-full shrink-0 items-center justify-center gap-2 rounded-xl bg-orange px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-orange-dark sm:w-auto"
        >
          <Plus size={16} aria-hidden="true" /> Add {collection.singular}
        </button>
      </div>

      {warning && editing === null && <p role="status" className="mt-4 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800">{warning}</p>}
      {error && editing === null && (
        <p role="alert" className="mt-4 text-sm font-medium text-red-600">
          {error}
        </p>
      )}

      {/* List */}
      <div className="mt-6 overflow-hidden rounded-2xl border border-navy/10 bg-white shadow-sm">
        {loading ? (
          <div className="grid place-items-center p-12">
            <Loader2 className="animate-spin text-navy/40" />
          </div>
        ) : rows.length === 0 ? (
          <p className="p-10 text-center text-sm text-navy/50">
            Nothing here yet — add your first{" "}
            {collection.singular.toLowerCase()}.
          </p>
        ) : (
          <>
            <div className="divide-y divide-navy/8 lg:hidden">
              {rows.map((row) => (
                <article key={row.id} className="p-4">
                  <div className="flex items-center justify-between gap-3">
                    <button
                      onClick={() => togglePublish(row)}
                      disabled={saving || uploading !== null}
                      className={clsx(
                        "flex min-h-10 items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-bold transition-colors",
                        row.published
                          ? "bg-green-100 text-green-700 hover:bg-green-200"
                          : "bg-navy/8 text-navy/50 hover:bg-navy/15",
                      )}
                    >
                      {row.published ? (
                        <Eye size={13} aria-hidden="true" />
                      ) : (
                        <EyeOff size={13} aria-hidden="true" />
                      )}
                      {row.published ? "LIVE" : "DRAFT"}
                    </button>
                    <div className="flex gap-1">
                      <button
                        onClick={() => openEdit(row)}
                        disabled={saving || uploading !== null}
                        aria-label={`Edit ${collection.singular.toLowerCase()}`}
                        className="grid h-11 w-11 place-items-center rounded-xl text-navy/60 transition-colors hover:bg-navy/5 hover:text-navy"
                      >
                        <Pencil size={17} aria-hidden="true" />
                      </button>
                      <button
                        onClick={() => remove(row)}
                        disabled={saving || uploading !== null}
                        aria-label={`Delete ${collection.singular.toLowerCase()}`}
                        className="grid h-11 w-11 place-items-center rounded-xl text-navy/60 transition-colors hover:bg-red-50 hover:text-red-600"
                      >
                        <Trash2 size={17} aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                  <dl className="mt-3 divide-y divide-navy/5">
                    {collection.listCols.map((column) => (
                      <div
                        key={column}
                        className="grid grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] gap-3 py-2.5"
                      >
                        <dt className="text-xs font-semibold uppercase tracking-wide text-navy/45">
                          {column.replace(/_/g, " ")}
                        </dt>
                        <dd className="break-words text-right text-sm text-navy/80">
                          {String(row[column] ?? "â€”")}
                        </dd>
                      </div>
                    ))}
                  </dl>
                </article>
              ))}
            </div>

            <table className="hidden w-full table-fixed text-left text-sm lg:table">
              <thead className="border-b border-navy/10 bg-cream text-xs uppercase tracking-wide text-navy/50">
                <tr>
                  <th className="px-4 py-3">Status</th>
                  {collection.listCols.map((c) => (
                    <th key={c} className="px-4 py-3">
                      {c.replace(/_/g, " ")}
                    </th>
                  ))}
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-navy/5">
                {rows.map((row) => (
                  <tr key={row.id} className="hover:bg-cream/60">
                    <td className="px-4 py-3">
                      <button
                        onClick={() => togglePublish(row)}
                        disabled={saving || uploading !== null}
                        className={clsx(
                          "flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold transition-colors",
                          row.published
                            ? "bg-green-100 text-green-700 hover:bg-green-200"
                            : "bg-navy/8 text-navy/50 hover:bg-navy/15",
                        )}
                      >
                        {row.published ? (
                          <Eye size={12} />
                        ) : (
                          <EyeOff size={12} />
                        )}
                        {row.published ? "LIVE" : "DRAFT"}
                      </button>
                    </td>
                    {collection.listCols.map((c) => (
                      <td
                        key={c}
                        className="max-w-56 truncate px-4 py-3 text-navy/80"
                      >
                        {String(row[c] ?? "—")}
                      </td>
                    ))}
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-1.5">
                        <button
                          onClick={() => openEdit(row)}
                          disabled={saving || uploading !== null}
                          aria-label={`Edit ${collection.singular.toLowerCase()}`}
                          className="grid h-8 w-8 place-items-center rounded-lg text-navy/60 transition-colors hover:bg-navy/5 hover:text-navy"
                        >
                          <Pencil size={15} aria-hidden="true" />
                        </button>
                        <button
                          onClick={() => remove(row)}
                          disabled={saving || uploading !== null}
                          aria-label={`Delete ${collection.singular.toLowerCase()}`}
                          className="grid h-8 w-8 place-items-center rounded-lg text-navy/60 transition-colors hover:bg-red-50 hover:text-red-600"
                        >
                          <Trash2 size={15} aria-hidden="true" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </>
        )}
      </div>

      <div className="mt-4 flex items-center justify-between gap-3 text-sm">
        <button type="button" disabled={page === 0 || loading || saving || uploading !== null} onClick={() => goToPage(page - 1)} className="min-h-11 rounded-xl border border-navy/15 px-4 font-semibold disabled:opacity-40">Previous</button>
        <span className="text-navy/60">Page {page + 1}</span>
        <button type="button" disabled={!hasMore || loading || saving || uploading !== null} onClick={() => goToPage(page + 1)} className="min-h-11 rounded-xl border border-navy/15 px-4 font-semibold disabled:opacity-40">Next</button>
      </div>

      {/* Editor drawer */}
      {editing !== null && (
        <div className="fixed inset-0 z-50 flex justify-end overflow-hidden bg-navy/40 backdrop-blur-sm">
          <div className="flex h-dvh w-full flex-col bg-white shadow-2xl sm:max-w-lg">
            <div className="flex min-h-16 items-center justify-between border-b border-navy/10 px-4 py-3 sm:px-6 sm:py-4">
              <h2 className="font-heading font-bold text-navy">
                {editing === "new"
                  ? `Add ${collection.singular}`
                  : `Edit ${collection.singular}`}
              </h2>
              <button
                onClick={() => setEditing(null)}
                aria-label="Close editor"
                disabled={saving || uploading !== null}
                className="grid h-11 w-11 place-items-center rounded-full text-navy transition-colors hover:bg-navy/5"
              >
                <X size={18} aria-hidden="true" />
              </button>
            </div>

            <div className="flex-1 space-y-5 overflow-y-auto overscroll-contain px-4 py-5 sm:px-6">
              {collection.fields.map((f) => (
                <div key={f.name}>
                  <label
                    htmlFor={`field-${f.name}`}
                    className="text-xs font-semibold uppercase tracking-wide text-navy/60"
                  >
                    {f.label}{" "}
                    {f.required && <span className="text-orange">*</span>}
                  </label>

                  {(f.type === "text" ||
                    f.type === "number" ||
                    f.type === "date") && (
                    <input
                      id={`field-${f.name}`}
                      type={
                        f.type === "number"
                          ? "number"
                          : f.type === "date"
                            ? "date"
                            : "text"
                      }
                      value={form[f.name] ?? ""}
                      onChange={(e) => set(f.name, e.target.value)}
                      className="mt-1.5 min-h-11 w-full rounded-xl border border-navy/15 px-4 py-2.5 text-base text-navy outline-none focus:border-orange focus:ring-2 focus:ring-orange/20 sm:text-sm"
                    />
                  )}

                  {(f.type === "textarea" || f.type === "paragraphs") && (
                    <textarea
                      id={`field-${f.name}`}
                      rows={f.type === "paragraphs" ? 10 : 3}
                      value={form[f.name] ?? ""}
                      onChange={(e) => set(f.name, e.target.value)}
                      className="mt-1.5 w-full rounded-xl border border-navy/15 px-4 py-2.5 text-base text-navy outline-none focus:border-orange focus:ring-2 focus:ring-orange/20 sm:text-sm"
                    />
                  )}

                  {collection.slug === "blogs" && f.name === "content" && (
                    <BlogContentPreview
                      content={String(form.content ?? "")}
                      title={String(form.title ?? "")}
                      excerpt={String(form.excerpt ?? "")}
                      readMins={Number(form.read_mins)}
                      language={String(form.language ?? "")}
                    />
                  )}

                  {f.type === "tags" && (
                    <input
                      id={`field-${f.name}`}
                      value={form[f.name] ?? ""}
                      onChange={(e) => set(f.name, e.target.value)}
                      className="mt-1.5 min-h-11 w-full rounded-xl border border-navy/15 px-4 py-2.5 text-base text-navy outline-none focus:border-orange focus:ring-2 focus:ring-orange/20 sm:text-sm"
                    />
                  )}

                  {f.type === "select" && (
                    <select
                      id={`field-${f.name}`}
                      value={form[f.name] ?? f.options?.[0]}
                      onChange={(e) => set(f.name, e.target.value)}
                      className="mt-1.5 min-h-11 w-full rounded-xl border border-navy/15 bg-white px-4 py-2.5 text-base text-navy outline-none focus:border-orange sm:text-sm"
                    >
                      {f.options?.map((o) => (
                        <option key={o} value={o}>
                          {o}
                        </option>
                      ))}
                    </select>
                  )}

                  {f.type === "boolean" && (
                    <button
                      id={`field-${f.name}`}
                      type="button"
                      onClick={() => set(f.name, !form[f.name])}
                      className={clsx(
                        "mt-1.5 flex min-h-11 w-full items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-medium transition-colors",
                        form[f.name]
                          ? "border-orange bg-orange/10 text-orange"
                          : "border-navy/15 text-navy/60",
                      )}
                    >
                      <span
                        className={clsx(
                          "grid h-4 w-4 place-items-center rounded border",
                          form[f.name]
                            ? "border-orange bg-orange text-white"
                            : "border-navy/30",
                        )}
                      >
                        {form[f.name] && <Check size={11} />}
                      </span>
                      {form[f.name] ? "Yes" : "No"}
                    </button>
                  )}

                  {(f.type === "file" || f.type === "image") && (
                    <div className="mt-1.5">
                      <label
                        className={clsx(
                          "flex min-h-14 cursor-pointer items-center justify-center gap-2 rounded-xl border-2 border-dashed px-4 py-4 text-center text-sm font-medium transition-colors focus-within:ring-2 focus-within:ring-orange/30",
                          form[f.name]
                            ? "border-green-300 bg-green-50 text-green-700"
                            : "border-navy/20 text-navy/60 hover:border-orange hover:text-orange",
                        )}
                      >
                        {uploading === f.name ? (
                          <>
                            <Loader2 size={16} className="animate-spin" />{" "}
                            Uploading…
                          </>
                        ) : form[f.name] ? (
                          <>
                            <Check size={16} /> Uploaded — click to replace
                          </>
                        ) : (
                          <>
                            <UploadCloud size={16} /> Click to upload
                          </>
                        )}
                        <input
                          id={`field-${f.name}`}
                          type="file"
                          accept={f.accept}
                          disabled={saving || uploading !== null}
                          className="sr-only"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            e.target.value = "";
                            if (file) void uploadFile(f, file);
                          }}
                        />
                      </label>
                      {f.type === "file" && form[f.name] && (
                        <a
                          href={form[f.name]}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="mt-2 inline-flex min-h-11 items-center text-sm font-semibold text-navy underline underline-offset-4"
                        >
                          View uploaded PDF
                        </a>
                      )}
                      {f.type === "image" && form[f.name] && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={form[f.name]}
                          alt="preview"
                          className="mt-2 h-24 rounded-lg object-cover"
                        />
                      )}
                    </div>
                  )}

                  {f.help && (
                    <p className="mt-1 text-xs text-navy/45">{f.help}</p>
                  )}
                </div>
              ))}
            </div>

            <div className="border-t border-navy/10 px-4 pt-4 pb-[calc(1rem+env(safe-area-inset-bottom))] sm:px-6 sm:pb-4">
              {error && (
                <p
                  role="alert"
                  className="mb-3 text-sm font-medium text-red-600"
                >
                  {error}
                </p>
              )}
              <div className="grid grid-cols-2 gap-3">
                <button
                  onClick={save}
                  disabled={saving || uploading !== null}
                  className="flex min-h-12 items-center justify-center gap-2 rounded-xl bg-orange px-4 py-3 font-semibold text-white transition-colors hover:bg-orange-dark disabled:opacity-60"
                >
                  {saving ? (
                    <Loader2 size={17} className="animate-spin" />
                  ) : (
                    "Save"
                  )}
                </button>
                <button
                  onClick={() => setEditing(null)}
                  disabled={saving || uploading !== null}
                  className="min-h-12 rounded-xl border border-navy/15 px-4 py-3 font-semibold text-navy transition-colors hover:bg-navy/5"
                >
                  Cancel
                </button>
              </div>
              <p className="mt-2 text-xs text-navy/45">
                New items start as DRAFT — press the status badge in the list to
                make them LIVE.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function BlogContentPreview({
  content,
  title,
  excerpt,
  readMins,
  language,
}: {
  content: string;
  title: string;
  excerpt: string;
  readMins: number;
  language: string;
}) {
  const warnings = getArticlePublishingWarnings(content);
  const previewExcerpt = getArticleExcerpt(content, excerpt);
  const readingMinutes = getArticleReadMins(content, readMins);
  const articleLanguage = resolveArticleLanguage(language, content);
  return (
    <div className="mt-3 space-y-3">
      <details className="rounded-xl border border-navy/10 bg-cream p-3 text-sm text-navy/75">
        <summary className="cursor-pointer font-semibold text-navy">Formatting guide</summary>
        <p className="mt-3">The title above is the article heading. In the body, use <code>## Section heading</code> and <code>### Subheading</code>. Put a blank line between paragraphs.</p>
        <p className="mt-2">Use <code>- List item</code>, <code>1. First step</code>, <code>**important text**</code>, and <code>[Official notice](https://…)</code>. Markdown tables are supported. Pasted line breaks are preserved; plain text is never automatically turned into headings or tables.</p>
        <p className="mt-2">Leave the excerpt or reading time empty to calculate it from the article when saving. Choose the article’s language and add author/reviewer details only when they are known.</p>
      </details>
      {warnings.length > 0 && (
        <div className="rounded-xl bg-amber-50 p-3 text-sm text-amber-900">
          <p className="font-semibold">Before publishing</p>
          <ul className="mt-2 list-disc space-y-2 pl-5">
            {warnings.map((message) => <li key={message}>{message}</li>)}
          </ul>
        </div>
      )}
      <details className="rounded-xl border border-navy/15 bg-white p-4" open>
        <summary className="cursor-pointer text-sm font-semibold text-navy">Live article preview</summary>
        <article lang={typeof articleLanguage === "string" ? articleLanguage : undefined} className="mt-4 min-w-0 overflow-hidden">
          {title && <h3 className="font-heading text-xl font-bold text-navy">{title}</h3>}
          {readingMinutes > 0 && <p className="mt-2 text-xs text-navy/55">{readingMinutes} min read · {Array.isArray(articleLanguage) ? "Bengali + English" : articleLanguage === "bn-IN" ? "Bengali" : "English"}</p>}
          {previewExcerpt && <p className="mt-3 text-sm leading-relaxed text-navy/65">{previewExcerpt}</p>}
          {content.trim() ? <div className="mt-5"><MarkdownContent content={content} /></div> : <p className="mt-3 text-sm text-navy/50">Write or paste your article above to preview it here.</p>}
        </article>
      </details>
    </div>
  );
}
