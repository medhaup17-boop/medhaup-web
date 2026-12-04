import { unified } from "unified";
import remarkParse from "remark-parse";
import remarkGfm from "remark-gfm";
import type { Root, RootContent } from "mdast";

const articleParser = unified().use(remarkParse).use(remarkGfm);

function markdownText(node: Root | RootContent): string {
  switch (node.type) {
    case "text":
    case "inlineCode":
      return node.value;
    case "image":
    case "imageReference":
      return node.alt ?? "";
    case "code":
    case "html":
    case "definition":
    case "footnoteReference":
    case "thematicBreak":
    case "break":
      return " ";
    case "link": {
      const label = node.children.map(markdownText).join("");
      // Autolinks are useful sources, but raw URLs make poor article summaries.
      return label === node.url && /^(?:https?:\/\/|mailto:)/i.test(node.url) ? " " : label;
    }
  }
  if (!("children" in node)) return "";
  // Inline marks concatenate so `pre**fix**` stays one word. Block boundaries
  // and table cells need spaces, regardless of the original Markdown layout.
  const separator = ["root", "blockquote", "list", "listItem", "table", "tableRow", "footnoteDefinition"].includes(node.type) ? " " : "";
  return node.children.map(markdownText).join(separator);
}

/** Shared, side-effect-free publishing helpers. They never rewrite article content. */
export function articlePlainText(content: string): string {
  return markdownText(articleParser.parse(content)).replace(/\s+/g, " ").trim();
}

export function getArticleExcerpt(content: string, providedExcerpt?: string): string {
  if (providedExcerpt?.trim()) return providedExcerpt.trim();
  const text = articlePlainText(content);
  const characters = Array.from(text);
  if (characters.length <= 180) return text;
  const shortened = characters.slice(0, 177).join("");
  const boundary = shortened.lastIndexOf(" ");
  return `${boundary > 100 ? shortened.slice(0, boundary) : shortened}…`;
}

export function getArticleReadMins(content: string, readMins?: number | null): number {
  if (typeof readMins === "number" && Number.isInteger(readMins) && readMins > 0) {
    return readMins;
  }
  const text = articlePlainText(content);
  return text ? Math.max(1, Math.ceil(text.split(/\s+/u).length / 200)) : 0;
}

export function resolveArticleLanguage(
  language: string | null | undefined,
  content: string,
): string | string[] {
  if (language === "Bengali + English") return ["bn-IN", "en-IN"];
  if (language === "Bengali" || language === "bn-IN") return "bn-IN";
  if (language === "English" || language === "en-IN") return "en-IN";
  const text = articlePlainText(content);
  const bengaliLetters = text.match(/[\u0980-\u09ff]/g)?.length ?? 0;
  const latinLetters = text.match(/[a-z]/gi)?.length ?? 0;
  return bengaliLetters > latinLetters ? "bn-IN" : "en-IN";
}

/** D1 timestamps without an offset are UTC; reject malformed calendar dates. */
export function normalizeArticleDate(value?: string | null): string | undefined {
  const trimmed = value?.trim();
  if (!trimmed || !/^\d{4}-\d{2}-\d{2}(?:[T ][\d:.]+(?:Z|[+-]\d{2}:\d{2})?)?$/.test(trimmed)) return undefined;
  const day = trimmed.slice(0, 10);
  const calendarDate = new Date(`${day}T00:00:00Z`);
  if (!Number.isFinite(calendarDate.getTime()) || calendarDate.toISOString().slice(0, 10) !== day) return undefined;
  if (trimmed.length === 10) return day;
  const timestamp = trimmed.replace(" ", "T");
  const withZone = /(?:Z|[+-]\d{2}:\d{2})$/.test(timestamp) ? timestamp : `${timestamp}Z`;
  const parsed = new Date(withZone);
  return Number.isFinite(parsed.getTime()) ? parsed.toISOString() : undefined;
}

export function getArticleModifiedDate(
  published: string,
  updated?: string | null,
): string | undefined {
  const modified = normalizeArticleDate(updated);
  if (!modified) return undefined;
  const publishedDate = normalizeArticleDate(published);
  if (publishedDate && Date.parse(modified) < Date.parse(publishedDate)) return undefined;
  return modified;
}

export function getArticlePerson(name?: string | null, url?: string | null) {
  const trimmedName = name?.trim();
  if (!trimmedName) return undefined;
  let profileUrl: string | undefined;
  try {
    const parsed = new URL(url?.trim() ?? "");
    if (parsed.protocol === "https:" && !parsed.username && !parsed.password) profileUrl = parsed.href;
  } catch {
    // A missing/invalid profile link must not hide a supplied byline.
  }
  return { "@type": "Person" as const, name: trimmedName, ...(profileUrl ? { url: profileUrl } : {}) };
}

/** Advisory checks only: authors remain responsible for facts and structure. */
export function getArticlePublishingWarnings(content: string): string[] {
  const words = articlePlainText(content).split(/\s+/u).filter(Boolean).length;
  const warnings: string[] = [];
  if (words >= 300 && !/\n\s*\n/.test(content)) {
    warnings.push("This is a long block of text. Add blank lines between paragraphs; use headings or lists where they help readers. Your text will not be reformatted automatically.");
  }
  if (words >= 500 && !/^\s{0,3}#{1,6}\s+\S/m.test(content)) {
    warnings.push("This long article has no Markdown headings. Add ## section headings and ### subheadings where appropriate.");
  }
  if (words >= 80 && !/https:\/\/[^\s<>]+/i.test(content)) {
    warnings.push("No source links found. For exam dates, eligibility or other official facts, add links to the relevant official notices and state which exam year they cover.");
  }
  return warnings;
}
