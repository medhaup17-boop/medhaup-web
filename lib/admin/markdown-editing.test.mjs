import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import ts from "typescript";
import { unified } from "unified";
import remarkParse from "remark-parse";

const source = ts.transpileModule(readFileSync(new URL("./markdown-editing.ts", import.meta.url), "utf8"), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText;
const loaded = { exports: {} };
new Function("module", "exports", source)(loaded, loaded.exports);
const { createImageMarkdown, createLinkMarkdown, formatMarkdown, replaceMarkdownSelection, normalizeBlogImageUrl, validateBlogImageFile } = loaded.exports;
const parser = unified().use(remarkParse);

test("inserted images preserve punctuation, parenthesized URLs, alt text and quoted captions", () => {
  const url = "https://images.example.com/nursing_(class).webp";
  const alt = "A [nurse] with *equipment* and a \\ board";
  const caption = 'Practice with "care" \\ image credit';
  const markdown = createImageMarkdown(url, alt, caption);
  const node = parser.parse(markdown).children[0].children[0];
  assert.equal(node.type, "image");
  assert.equal(node.url, url);
  assert.equal(node.alt, alt);
  assert.equal(node.title, caption);
});

test("image URL validation rejects executable, embedded and ambiguous destinations", () => {
  for (const url of ["javascript:alert(1)", "data:image/png;base64,a", "//evil.example/x", "https://user:password@example.com/x", "https://a.example/x\nother", "/\\evil.example/x", "http://example.com/x"]) {
    assert.throws(() => normalizeBlogImageUrl(url));
  }
  assert.equal(normalizeBlogImageUrl(" /images/class.webp "), "/images/class.webp");
  assert.throws(() => createImageMarkdown("/image.png", "   "), /Describe/);
});

test("link insertion escapes literal labels and rejects unsafe protocols", () => {
  const markdown = createLinkMarkdown("https://example.com/(exam)", "[Official] notice");
  const node = parser.parse(markdown).children[0].children[0];
  assert.equal(node.type, "link");
  assert.equal(node.url, "https://example.com/(exam)");
  assert.equal(node.children[0].value, "[Official] notice");
  assert.throws(() => createLinkMarkdown("javascript:alert(1)", "Click"));
  assert.throws(() => createLinkMarkdown("//example.com", "Click"));
  assert.match(createLinkMarkdown("#sources", "Sources"), /^\[Sources\]/);
});

test("client image constraints match storage extensions, MIME types and 8 MiB limit", () => {
  validateBlogImageFile({ name: "CLASS.JPEG", type: "image/jpeg", size: 8 * 1024 * 1024 });
  for (const file of [
    { name: "class.png", type: "image/jpeg", size: 100 },
    { name: "class.svg", type: "image/svg+xml", size: 100 },
    { name: "class.png", type: "image/png", size: 0 },
    { name: "class.png", type: "image/png", size: 8 * 1024 * 1024 + 1 },
  ]) assert.throws(() => validateBlogImageFile(file));
});

test("bold formatting preserves the selection and toggles existing markers", () => {
  const formatted = formatMarkdown("The exam guide", 4, 8, "bold");
  assert.deepEqual(formatted, { value: "The **exam** guide", start: 6, end: 10 });
  assert.deepEqual(formatMarkdown(formatted.value, formatted.start, formatted.end, "bold"), { value: "The exam guide", start: 4, end: 8 });
});

test("list formatting respects selected line boundaries and remains reversible", () => {
  const original = "one\ntwo\nthree";
  const formatted = formatMarkdown(original, 0, 8, "number");
  assert.equal(formatted.value, "1. one\n2. two\nthree");
  assert.equal(formatMarkdown(formatted.value, formatted.start, formatted.end, "number").value, original);
  assert.equal(formatMarkdown("\nbody", 0, 0, "heading").value, "## Your text\nbody");
});

test("images inserted mid-paragraph get block spacing without losing adjacent prose", () => {
  const edit = replaceMarkdownSelection("BeforeAfter", 6, 6, "![Class](/class.png)", true);
  assert.equal(edit.value, "Before\n\n![Class](/class.png)\n\nAfter");
  assert.equal(edit.value.slice(edit.start), "\n\nAfter");
  assert.equal(replaceMarkdownSelection("Before\n\nAfter", 8, 8, "---", true).value, "Before\n\n---\n\nAfter");
});

test("code block insertion keeps nested backticks inside one fenced block", () => {
  const code = "```js\nalert('example')\n```";
  const edit = formatMarkdown(code, 0, code.length, "codeblock");
  const tree = parser.parse(edit.value);
  assert.equal(tree.children.length, 1);
  assert.equal(tree.children[0].type, "code");
  assert.equal(tree.children[0].value, code);
});
