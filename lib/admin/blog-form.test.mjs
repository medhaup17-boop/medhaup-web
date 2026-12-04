import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import ts from "typescript";

const source = ts.transpileModule(readFileSync(new URL("./blog-form.ts", import.meta.url), "utf8"), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText;
const loaded = { exports: {} };
new Function("module", "exports", source)(loaded, loaded.exports);
const { blogFormPayload, blogRowToForm, slugifyBlogTitle } = loaded.exports;

const article = {
  id: "post-1",
  title: "Exam preparation",
  slug: "exam-preparation",
  content: "A short introduction.",
  date: "2026-12-04",
  published: false,
};

test("editing and saving preserves significant Markdown whitespace and image syntax exactly", () => {
  const content = '    indented code\n\n## Bengali: বাংলা\n\nA deliberate break.  \nNext line.\n\n![Class](<https://cdn.example.com/nursing_(class).webp> "Image credit")\n\n| First | Second |\n| --- | --- |\n| A | B |\n\n';
  const form = blogRowToForm({ ...article, content });
  assert.equal(form.content, content);
  const payload = blogFormPayload(form, true);
  assert.equal(payload.content, content);
  assert.equal(form.content, content, "serialization must not mutate the editable draft");
});

test("legacy paragraph arrays become Markdown paragraphs without trimming their content", () => {
  const paragraphs = ["First paragraph.", "  Indented second paragraph.  ", "## A heading\n\nText."];
  const form = blogRowToForm({ ...article, content: paragraphs });
  assert.equal(form.content, paragraphs.join("\n\n"));
  assert.equal(blogFormPayload(form, false).content, paragraphs.join("\n\n"));
  assert.deepEqual(paragraphs, ["First paragraph.", "  Indented second paragraph.  ", "## A heading\n\nText."]);
});

test("drafts can save a title without a body; publishing requires article text", () => {
  const form = { ...blogRowToForm(), title: "New article", content: "\n  " };
  assert.equal(blogFormPayload(form, false).published, false);
  assert.equal(blogFormPayload(form, false).content, "\n  ");
  assert.throws(() => blogFormPayload(form, true), /article before publishing/);
  for (const published of [false, true]) {
    assert.throws(() => blogFormPayload({ ...form, title: " \t " }, published), /title before saving/);
  }
});

test("Bengali titles retain their language and require an explicit usable English slug", () => {
  const form = { ...blogRowToForm(), title: "নার্সিং পরীক্ষার প্রস্তুতি", content: "প্রস্তুতির নির্দেশিকা।" };
  assert.throws(() => blogFormPayload(form, false), /URL slug/);
  const payload = blogFormPayload({ ...form, slug: "nursing-exam-preparation" }, true);
  assert.equal(payload.title, form.title);
  assert.equal(payload.content, form.content);
  assert.equal(payload.slug, "nursing-exam-preparation");
});

test("existing slugs remain stable when titles change and invalid slugs fail before saving", () => {
  const form = { ...blogRowToForm(article), title: "A much better title" };
  assert.equal(blogFormPayload(form, true).slug, article.slug);
  assert.equal(slugifyBlogTitle("  --ANM / GNM: Exam 2027!!-- "), "anm-gnm-exam-2027");
  for (const slug of ["Uppercase", "two--hyphens", "trailing-", "-leading", "not/a/slug", "a".repeat(161)]) {
    assert.throws(() => blogFormPayload({ ...form, slug }, false), /URL slug/);
  }
  assert.equal(blogFormPayload({ ...form, slug: " " }, false).slug, "a-much-better-title");
});

test("reading time supports automatic estimates and rejects fractional or invalid values", () => {
  const form = blogRowToForm(article);
  assert.equal(blogFormPayload({ ...form, read_mins: "" }, true).read_mins, 0);
  assert.equal(blogFormPayload({ ...form, read_mins: "0" }, true).read_mins, 0);
  assert.equal(blogFormPayload({ ...form, read_mins: "8" }, true).read_mins, 8);
  for (const read_mins of ["-1", "2.5", "Infinity", "unknown"]) {
    assert.throws(() => blogFormPayload({ ...form, read_mins }, false), /Reading time/);
  }
});

test("serialization deduplicates tags, clears cover images and preserves supplied metadata", () => {
  const form = {
    ...blogRowToForm(article),
    excerpt: "An intentionally written summary.",
    tags: " Exams, Strategy, Exams, , বাংলা ",
    cover: "  ",
    author_name: "Actual Author",
    author_url: "https://example.com/author",
    reviewer_name: "Actual Reviewer",
    reviewed_date: "2026-12-03",
  };
  const payload = blogFormPayload(form, true);
  assert.deepEqual(payload.tags, ["Exams", "Strategy", "বাংলা"]);
  assert.equal(payload.cover, null);
  assert.equal(payload.excerpt, form.excerpt);
  assert.equal(payload.author_name, form.author_name);
  assert.equal(payload.author_url, form.author_url);
  assert.equal(payload.reviewer_name, form.reviewer_name);
  assert.equal(payload.reviewed_date, form.reviewed_date);
  assert.equal(Object.hasOwn(payload, "id"), false, "editor sends only editable fields");
});

test("new drafts reset every prior article field and confirmed saves use server metadata", () => {
  const confirmed = blogRowToForm({
    ...article, read_mins: 6, excerpt: "Generated on save.", tags: ["Exam", "Guide"],
    cover: "https://cdn.example.com/cover.webp", author_name: "Author", reviewer_name: "Reviewer",
  });
  assert.equal(confirmed.read_mins, "6");
  assert.equal(confirmed.excerpt, "Generated on save.");
  assert.equal(confirmed.tags, "Exam, Guide");
  const fresh = blogRowToForm();
  for (const key of ["title", "slug", "content", "excerpt", "cover", "read_mins", "tags", "author_name", "author_url", "reviewer_name", "reviewer_url", "reviewed_date"]) {
    assert.equal(fresh[key], "", `${key} must not leak into another post`);
  }
  assert.equal(fresh.language, "Auto-detect");
  assert.match(fresh.date, /^\d{4}-\d{2}-\d{2}$/);
});
