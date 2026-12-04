import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { test } from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import ts from "typescript";

const require = createRequire(import.meta.url);
function loadComponent(file, overrides = {}) {
  const source = ts.transpileModule(readFileSync(new URL(file, import.meta.url), "utf8"), {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
      jsx: ts.JsxEmit.ReactJSX,
      esModuleInterop: true,
    },
  }).outputText;
  const loadedModule = { exports: {} };
  new Function("require", "module", "exports", source)(
    (name) => overrides[name] ?? require(name), loadedModule, loadedModule.exports,
  );
  return loadedModule.exports;
}
const imageModule = loadComponent("./BlogImage.tsx");
const MarkdownContent = loadComponent("./MarkdownContent.tsx", {
  "@/components/ui/BlogImage": imageModule,
}).default;
const render = (content) => renderToStaticMarkup(createElement(MarkdownContent, { content }));

test("article images retain alt text, safe remote URLs and captions in valid paragraph markup", () => {
  const html = render('Before ![A nursing diagram](https://images.example.test/diagram.png "Anatomy overview") after.');
  assert.match(html, /src="https:\/\/images\.example\.test\/diagram\.png"/);
  assert.match(html, /alt="A nursing diagram"/);
  assert.match(html, /loading="lazy"/);
  assert.match(html, /Anatomy overview/);
  assert.doesNotMatch(html, /<figure|<div[^>]*>[^<]*<\/p>/);
  assert.match(html, /Before <span/);
});

test("reference images render and unsafe image or link schemes never reach a source attribute", () => {
  const html = render('![Chart][chart]\n\n[chart]: https://cdn.example.test/chart.webp "Chart caption"\n\n[bad](javascript:alert%281%29)\n\n![bad](data:image/svg+xml;base64,AAA)');
  assert.match(html, /src="https:\/\/cdn\.example\.test\/chart\.webp"/);
  assert.match(html, /Chart caption/);
  assert.doesNotMatch(html, /(?:href|src)="(?:javascript:|data:)/);
  assert.match(html, /Image unavailable/);
});

test("GFM tables keep alignment and ordered lists keep their starting number", () => {
  const html = render('| Topic | Marks |\n| :--- | ---: |\n| Biology | 40 |\n\n3. Third\n4. Fourth\n\n- [x] Ready\n- [ ] Review');
  assert.match(html, /text-align:right/);
  assert.match(html, /scope="col"/);
  assert.match(html, /<ol start="3"/);
  assert.match(html, /type="checkbox"[^>]*checked=""/);
  assert.match(html, /aria-label="Incomplete task"/);
  assert.match(html, /role="region"/);
});

test("code blocks preserve indentation and language while inline code remains inline", () => {
  const html = render('Use `total`.\n\n```js\nconst total = 2;\n  console.log(total);\n```');
  assert.match(html, /<p[^>]*>Use <code/);
  assert.match(html, /<pre[^>]*><code[^>]*language-js/);
  assert.match(html, /const total = 2;\n  console\.log\(total\);/);
});

test("article headings include smaller levels and repeated Bengali headings have unique anchors", () => {
  const html = render('## পরীক্ষা\n\n## পরীক্ষা\n\n#### Detail\n\n##### Note\n\n###### Footnote');
  assert.match(html, /id="পরীক্ষা"/);
  assert.match(html, /id="পরীক্ষা-2"/);
  assert.match(html, /<h4 /);
  assert.match(html, /<h5 /);
  assert.match(html, /<h6 /);
});

test("standard Markdown fragment links match heading anchors without collisions", () => {
  const html = render('[Jump](#details)\n\n## Details\n\n## A\n\n## A\n\n## A-2\n\n## A');
  assert.match(html, /href="#details"/);
  assert.match(html, /id="details"/);
  const ids = [...html.matchAll(/ id="([^"]+)"/g)].map((match) => match[1]);
  assert.deepEqual(ids, ["details", "a", "a-2", "a-2-2", "a-3"]);
  assert.equal(new Set(ids).size, ids.length);
});

test("raw HTML is ignored and external links carry isolation attributes", () => {
  const html = render('<script>alert(1)</script>\n\n<img src=x onerror="alert(1)">\n\n[Notice](https://example.test/notice)');
  assert.doesNotMatch(html, /<script|onerror=|src="x"/);
  assert.match(html, /target="_blank"/);
  assert.match(html, /rel="noopener noreferrer"/);
});

test("broken article image shows a fallback and a replacement URL can load", () => {
  let failed = null;
  const Image = loadComponent("./BlogImage.tsx", {
    react: { useState: () => [failed, (next) => { failed = next; }] },
  }).default;
  const props = { src: "https://example.test/old.png", alt: "Anatomy", fill: true };
  const initial = Image(props);
  initial.props.children[0].props.onError();
  assert.match(renderToStaticMarkup(Image(props)), /Image unavailable: Anatomy/);
  assert.match(renderToStaticMarkup(Image({ ...props, src: "https://example.test/new.png" })), /<img/);
  assert.doesNotMatch(renderToStaticMarkup(Image({ ...props, src: "//example.test/image.png" })), /<img/);
});
