import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { test } from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import ts from "typescript";

const require = createRequire(import.meta.url);
function loadTs(path, imports = {}) {
  const output = ts.transpileModule(readFileSync(new URL(path, import.meta.url), "utf8"), {
    fileName: path,
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true },
  }).outputText;
  const loaded = { exports: {} };
  new Function("require", "module", "exports", output)(
    (name) => Object.hasOwn(imports, name) ? imports[name] : require(name),
    loaded, loaded.exports,
  );
  return loaded.exports;
}
const helpers = loadTs("../lib/article-content.ts");
const seo = loadTs("../lib/seo.ts");
const utils = loadTs("../lib/utils.ts");
const blogImage = loadTs("../components/ui/BlogImage.tsx");
const { default: MarkdownContent } = loadTs("../components/ui/MarkdownContent.tsx", {
  "react-markdown": { __esModule: true, default: ReactMarkdown },
  "remark-gfm": { __esModule: true, default: remarkGfm },
  "@/components/ui/BlogImage": blogImage,
});
const { default: JsonLd } = loadTs("../components/seo/JsonLd.tsx");

test("excerpt and reading time fallbacks handle Markdown, Bengali and explicit editorial values", () => {
  const markdown = "## Eligibility\n\nRead the **official** [notice](https://example.test/notice) first.\n\n- Check the year";
  const excerpt = helpers.getArticleExcerpt(markdown);
  assert.equal(excerpt, "Eligibility Read the official notice first. Check the year");
  assert.equal(helpers.getArticleExcerpt(markdown, "  A supplied summary.  "), "A supplied summary.");
  assert.ok(Array.from(helpers.getArticleExcerpt("শিক্ষার্থী ".repeat(100))).length <= 180);
  assert.equal(helpers.getArticleReadMins("word ".repeat(401), 0), 3);
  assert.equal(helpers.getArticleReadMins("শিক্ষার্থী ".repeat(201)), 2);
  assert.equal(helpers.getArticleReadMins(markdown, 7), 7);
  assert.equal(helpers.getArticleReadMins(markdown, -2), 1);
  assert.equal(helpers.getArticleReadMins(" "), 0);
});

test("article plain text handles image and link destinations, captions and reference definitions", () => {
  const markdown = [
    "## Guide",
    'Read [the **official notice**](<https://example.test/notice(v2).pdf> "Notice title") and ![A \\[label\\] chart](<https://images.example.test/chart(v2).png> "A visible caption").',
    "![Reference chart][diagram]",
    "[Read the handbook][source]",
    '[diagram]: https://images.example.test/chart(3).webp "Reference image caption"',
    '[source]: <https://example.test/handbook(2).pdf> "Handbook title"',
  ].join("\n\n");
  const expected = "Guide Read the official notice and A [label] chart. Reference chart Read the handbook";
  assert.equal(helpers.articlePlainText(markdown), expected);
  assert.equal(helpers.getArticleExcerpt(markdown), expected);
  assert.doesNotMatch(helpers.articlePlainText(markdown), /https:|caption|title|\.png|\.pdf/);
});

test("plain text preserves inline code, escaped punctuation and block boundaries while excluding code blocks", () => {
  const markdown = [
    "Use `array[i]` and `a_b` with pre**fix** and \\*literal\\*.",
    "```js\nconst hidden = 'do not count me';\n```",
    "    another hidden code block",
    "| Topic | Marks |\n| --- | ---: |\n| Biology | 40 |",
    "- [x] Read\n- [ ] Review",
  ].join("\n\n");
  assert.equal(helpers.articlePlainText(markdown), "Use array[i] and a_b with prefix and *literal*. Topic Marks Biology 40 Read Review");
  assert.equal(helpers.getArticleReadMins("```\n" + "hidden ".repeat(500) + "\n```"), 0);
});

test("autolinks, unused definitions and raw HTML do not leak into metadata or reading time", () => {
  const markdown = [
    "Visible introduction.",
    "<https://example.test/notice> https://example.test/source",
    '[unused]: https://example.test/unused "Unused title"',
    "<script>hidden script contents</script>",
    "A <em>readable</em> sentence.",
  ].join("\n\n");
  assert.equal(helpers.articlePlainText(markdown), "Visible introduction. A readable sentence.");
  const image = '![Study chart](<https://images.example.test/chart(2).png> "' + "caption ".repeat(500) + '")';
  assert.equal(helpers.getArticleExcerpt(image), "Study chart");
  assert.equal(helpers.getArticleReadMins(image), 1);
});

test("article language follows explicit editorial choice or the actual legacy body", () => {
  assert.equal(helpers.resolveArticleLanguage("Auto-detect", "নার্সিং পরীক্ষার প্রস্তুতি সম্পর্কে বিস্তারিত তথ্য"), "bn-IN");
  assert.equal(helpers.resolveArticleLanguage(undefined, "A detailed nursing exam preparation guide"), "en-IN");
  assert.equal(helpers.resolveArticleLanguage("Bengali", "ANM GNM 2027"), "bn-IN");
  assert.deepEqual(helpers.resolveArticleLanguage("Bengali + English", "A bilingual guide"), ["bn-IN", "en-IN"]);
});

test("dates use the saved modification timestamp and never invent freshness", () => {
  assert.equal(helpers.getArticleModifiedDate("2026-08-01", "2026-12-03 08:15:00"), "2026-12-03T08:15:00.000Z");
  assert.equal(helpers.getArticleModifiedDate("2026-08-01", undefined), undefined);
  assert.equal(helpers.getArticleModifiedDate("2026-08-01", "2026-07-31"), undefined);
  assert.equal(helpers.normalizeArticleDate("2026-02-31"), undefined);
  assert.equal(helpers.normalizeArticleDate("not a date"), undefined);
  assert.equal(helpers.normalizeArticleDate("2026-12-03T12:00:00+05:30"), "2026-12-03T06:30:00.000Z");
});

test("people metadata requires a name and never exposes unsafe profile URLs", () => {
  assert.equal(helpers.getArticlePerson("", "https://example.test/teacher"), undefined);
  assert.deepEqual(helpers.getArticlePerson("Teacher", "javascript:alert(1)"), { "@type": "Person", name: "Teacher" });
  assert.deepEqual(helpers.getArticlePerson("Teacher", "https://secret:password@example.test"), { "@type": "Person", name: "Teacher" });
  assert.deepEqual(helpers.getArticlePerson(" Teacher ", "https://example.test/teacher"), { "@type": "Person", name: "Teacher", url: "https://example.test/teacher" });
});

test("publishing warnings flag long unstructured paste without rewriting it", () => {
  const pasted = "Exam guidance ".repeat(300);
  assert.equal(helpers.getArticlePublishingWarnings(pasted).length, 3);
  assert.equal(pasted, "Exam guidance ".repeat(300));
  assert.deepEqual(helpers.getArticlePublishingWarnings("## Exam guidance\n\n" + pasted + "\n\n[Official notice](https://example.test/notice)"), []);
});

test("Markdown rendering preserves paragraphs, headings, lists, tables and safe links", () => {
  const content = "# Body heading\n\nFirst line\nSecond line\n\n## Details\n\n- First item\n- Second item\n\n| Topic | Notes |\n| --- | --- |\n| Exam | Official |\n\n[Source](https://example.test) [Jump](#details)";
  const html = renderToStaticMarkup(createElement(MarkdownContent, { content }));
  assert.doesNotMatch(html, /<h1/);
  assert.match(html, /<h2[^>]*>Body heading<\/h2>/);
  assert.match(html, /whitespace-pre-line[^>]*>First line\nSecond line<\/p>/);
  assert.match(html, /<ul[^>]*>[\s\S]*First item/);
  assert.match(html, /<table[\s\S]*<th[\s\S]*<td/);
  assert.match(html, /href="https:\/\/example.test" target="_blank" rel="noopener noreferrer"/);
  assert.match(html, /href="#details" class=/);
  assert.match(html, /<h2 id="details"/);
});

test("Markdown preview and public rendering do not execute raw HTML or javascript links", () => {
  const html = renderToStaticMarkup(createElement(MarkdownContent, { content: '<script>alert("unsafe")</script>\n\n[bad](javascript:alert(1))\n\nNormal text' }));
  assert.doesNotMatch(html, /<script|href="javascript:/);
  assert.match(html, /Normal text/);
});

const basePost = {
  id: "post-1", title: "নursing guide", slug: "nursing-guide", excerpt: "", content: "নার্সিং পরীক্ষার প্রস্তুতি সম্পর্কে বিস্তারিত তথ্য। ".repeat(220),
  cover: null, date: "2026-08-01", readMins: 0, tags: ["Preparation"], language: "Auto-detect",
};
function pageModule(post) {
  return loadTs("../app/(site)/blogs/[slug]/page.tsx", {
    "next/link": { __esModule: true, default: ({ href, children, ...props }) => createElement("a", { href, ...props }, children) },
    "next/navigation": { notFound() { throw new Error("not found"); } },
    "@/components/ui/BlogImage": blogImage,
    "@/lib/data": { getPostBySlug: async () => post, getPosts: async () => [post], getSiteSettings: async () => ({}) },
    "@/lib/settings": { waChatUrl: () => "https://wa.me/0000000000" },
    "@/lib/article-content": helpers,
    "@/lib/seo": seo,
    "@/lib/utils": utils,
    "@/components/ui/MarkdownContent": { __esModule: true, default: MarkdownContent },
    "@/components/seo/JsonLd": { __esModule: true, default: JsonLd },
  });
}

test("legacy article renders a real summary/read time and language without invented author or dates", async () => {
  const page = pageModule(basePost);
  const props = { params: Promise.resolve({ slug: basePost.slug }) };
  const metadata = await page.generateMetadata(props);
  const html = renderToStaticMarkup(await page.default(props));
  const schema = JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
  const article = schema["@graph"].find((item) => item["@type"] === "BlogPosting");
  assert.match(html, /<article lang="bn-IN"/);
  assert.doesNotMatch(html, /0 min read|Reviewed by|Updated /);
  assert.ok(metadata.description.length > 0);
  assert.equal(metadata.authors, null);
  assert.deepEqual(metadata.openGraph.authors, []);
  assert.equal(metadata.openGraph.locale, "bn_IN");
  assert.equal(article.inLanguage, "bn-IN");
  assert.equal(article.author, undefined);
  assert.equal(article.dateModified, undefined);
  assert.equal(article.publisher["@id"], `${seo.SITE_URL}/#organization`);
});

test("supplied author/reviewer and saved edit dates agree in visible article and metadata", async () => {
  const post = { ...basePost, authorName: "Teacher One", authorUrl: "https://example.test/teacher", reviewerName: "Teacher Two", reviewerUrl: "https://example.test/reviewer", reviewedDate: "2026-12-02", updatedAt: "2026-12-03 08:15:00" };
  const page = pageModule(post);
  const props = { params: Promise.resolve({ slug: post.slug }) };
  const metadata = await page.generateMetadata(props);
  const html = renderToStaticMarkup(await page.default(props));
  const graph = JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1])["@graph"];
  const article = graph.find((item) => item["@type"] === "BlogPosting");
  const webPage = graph.find((item) => item["@type"] === "WebPage");
  assert.match(html, /By <a[^>]*>Teacher One/);
  assert.match(html, /Reviewed by <a[^>]*>Teacher Two/);
  assert.match(html, /Updated <time dateTime="2026-12-03T08:15:00.000Z"/);
  assert.equal(metadata.openGraph.modifiedTime, article.dateModified);
  assert.equal(article.author.name, "Teacher One");
  assert.equal(webPage.reviewedBy.name, "Teacher Two");
  assert.equal(webPage.lastReviewed, "2026-12-02");
  assert.equal(article.reviewedBy, undefined, "review properties belong on the WebPage entity");
});

function findElement(node, predicate) {
  if (!node || typeof node !== "object") return undefined;
  if (Array.isArray(node)) {
    for (const child of node) { const found = findElement(child, predicate); if (found) return found; }
    return undefined;
  }
  return predicate(node) ? node : findElement(node.props?.children, predicate);
}

test("admin live preview reflects editing and saves the exact article content", async () => {
  const slots = [];
  let cursor = 0;
  const requests = [];
  const collection = loadTs("../lib/admin/collections.ts").COLLECTIONS.find((item) => item.slug === "blogs");
  const row = { id: "existing", title: "Existing guide", slug: "existing-guide", content: "Original paragraph", published: false, date: "2026-08-01", read_mins: 0, tags: [], language: "Auto-detect" };
  const hooks = {
    useRef(initial) { const position = cursor++; slots[position] ??= { current: initial }; return slots[position]; },
    useState(initial) { const position = cursor++; if (!Object.hasOwn(slots, position)) slots[position] = initial; return [slots[position], (value) => { slots[position] = typeof value === "function" ? value(slots[position]) : value; }]; },
    useEffect() { cursor += 1; },
  };
  const { default: Manager } = loadTs("../lib/admin/CollectionManager.tsx", {
    react: hooks,
    "@/lib/admin/api": { collectionPath: () => "/blogs/existing", adminRequest: async (url, init) => { requests.push({ url, ...init }); return { row }; }, uploadAsset() { throw new Error("no uploads in test"); } },
    "@/lib/admin/uploads": { formatFileSize: () => "", validatePdfUpload: async () => {} },
    "@/lib/admin/useCollectionRows": { useCollectionRows: () => ({ rows: [row], page: 0, hasMore: false, loading: false, goToPage() {}, removeRow() {}, replaceRow() {}, insertRow() {} }) },
    "@/components/ui/MarkdownContent": { __esModule: true, default: MarkdownContent },
    "@/lib/article-content": helpers,
  });
  function render() { cursor = 0; return Manager({ collection }); }
  findElement(render(), (node) => node.props?.["aria-label"] === "Edit post").props.onClick();
  const content = "## Official guidance\n\nFirst line\nSecond line\n\n[Notice](https://example.test/notice)";
  findElement(render(), (node) => node.props?.id === "field-content").props.onChange({ target: { value: content } });
  const html = renderToStaticMarkup(render());
  assert.match(html, /Live article preview/);
  assert.match(html, /<h2[^>]*>Official guidance<\/h2>/);
  assert.match(html, /First line\nSecond line/);
  await findElement(render(), (node) => node.type === "button" && node.props?.children === "Save").props.onClick();
  assert.equal(requests.length, 1);
  assert.equal(JSON.parse(requests[0].body).content, content);
  assert.equal(JSON.parse(requests[0].body).slug, row.slug);
});
