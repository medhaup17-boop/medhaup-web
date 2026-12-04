export const BLOG_IMAGE_MAX_BYTES = 8 * 1024 * 1024;
export const BLOG_IMAGE_ACCEPT = "image/jpeg,image/png,image/webp,image/gif";

export function validateBlogImageFile(file: Pick<File, "name" | "type" | "size">): void {
  const extensions: Record<string, string[]> = {
    "image/jpeg": ["jpg", "jpeg"],
    "image/png": ["png"],
    "image/webp": ["webp"],
    "image/gif": ["gif"],
  };
  const extension = file.name.split(".").pop()?.toLowerCase() ?? "";
  if (!extensions[file.type]?.includes(extension)) {
    throw new Error("Choose a JPEG, PNG, WebP or GIF image with a matching file extension.");
  }
  if (file.size < 1 || file.size > BLOG_IMAGE_MAX_BYTES) {
    throw new Error("Choose an image smaller than or equal to 8 MB.");
  }
}

export function normalizeBlogImageUrl(input: string): string {
  const value = input.trim();
  if (!value || /[\u0000-\u0020<>\\]/u.test(value)) {
    throw new Error("Enter a valid HTTPS image URL or a local path beginning with /.");
  }
  if (value.startsWith("/") && !value.startsWith("//")) return value;
  try {
    const url = new URL(value);
    if (url.protocol === "https:" && !url.username && !url.password) return url.href;
  } catch { /* Report a useful field error below. */ }
  throw new Error("Use an HTTPS image URL or a local path beginning with /.");
}

function escapeLabel(value: string): string {
  return value.trim().replace(/\s+/g, " ").replace(/[\\`*_[\]<>]/g, "\\$&");
}

export function createImageMarkdown(url: string, alt: string, caption = ""): string {
  if (!alt.trim()) throw new Error("Describe the image so readers using a screen reader can understand it.");
  const destination = normalizeBlogImageUrl(url);
  const title = caption.trim().replace(/\s+/g, " ").replace(/[\\"]/g, "\\$&");
  return `![${escapeLabel(alt)}](<${destination}>${title ? ` "${title}"` : ""})`;
}

export function createLinkMarkdown(url: string, label: string): string {
  const value = url.trim();
  if (!value || /[\u0000-\u0020<>\\]/u.test(value) || value.startsWith("//")) {
    throw new Error("Enter a valid link URL.");
  }
  if (!value.startsWith("/") && !value.startsWith("#")) {
    let parsed: URL;
    try { parsed = new URL(value); } catch { throw new Error("Use an HTTPS, HTTP, mailto or local link."); }
    if (!["https:", "http:", "mailto:"].includes(parsed.protocol) || parsed.username || parsed.password) {
      throw new Error("Use an HTTPS, HTTP, mailto or local link.");
    }
  }
  return `[${escapeLabel(label || value)}](<${value}>)`;
}

export type TextEdit = { value: string; start: number; end: number };
export type MarkdownAction = "bold" | "italic" | "strike" | "heading" | "subheading" | "quote" | "bullet" | "number" | "task" | "code" | "codeblock" | "table" | "divider";

export function replaceMarkdownSelection(content: string, start: number, end: number, text: string, block = false): TextEdit {
  const before = content.slice(0, start);
  const after = content.slice(end);
  const prefix = block && before && !before.endsWith("\n\n") ? (before.endsWith("\n") ? "\n" : "\n\n") : "";
  const suffix = block && after && !after.startsWith("\n\n") ? (after.startsWith("\n") ? "\n" : "\n\n") : "";
  const cursor = start + prefix.length + text.length;
  return { value: before + prefix + text + suffix + after, start: cursor, end: cursor };
}

export function formatMarkdown(content: string, start: number, end: number, action: MarkdownAction): TextEdit {
  const selected = content.slice(start, end);
  const wrappers = { bold: "**", italic: "*", strike: "~~", code: "`" };
  if (action in wrappers) {
    const marker = wrappers[action as keyof typeof wrappers];
    const text = selected || (action === "code" ? "code" : "text");
    if (start >= marker.length && content.slice(start - marker.length, start) === marker && content.slice(end, end + marker.length) === marker) {
      return { value: content.slice(0, start - marker.length) + selected + content.slice(end + marker.length), start: start - marker.length, end: end - marker.length };
    }
    return { value: content.slice(0, start) + marker + text + marker + content.slice(end), start: start + marker.length, end: start + marker.length + text.length };
  }
  if (action === "table") return replaceMarkdownSelection(content, start, end, "| Column one | Column two |\n| --- | --- |\n| First value | Second value |", true);
  if (action === "divider") return replaceMarkdownSelection(content, start, end, "---", true);
  if (action === "codeblock") {
    const text = selected || "Your code here";
    // Longer fences keep pasted code containing backticks inside the same block.
    const longest = Math.max(2, ...(text.match(/`+/g) ?? []).map((match) => match.length));
    const fence = "`".repeat(longest + 1);
    return replaceMarkdownSelection(content, start, end, `${fence}\n${text}\n${fence}`, true);
  }
  const lineStart = start === 0 ? 0 : content.lastIndexOf("\n", start - 1) + 1;
  const searchFrom = end > start && content[end - 1] === "\n" ? end - 1 : end;
  const nextBreak = content.indexOf("\n", searchFrom);
  const lineEnd = nextBreak < 0 ? content.length : nextBreak;
  const prefixes = { heading: "## ", subheading: "### ", quote: "> ", bullet: "- ", number: "1. ", task: "- [ ] " };
  const prefix = prefixes[action as keyof typeof prefixes];
  const source = content.slice(lineStart, lineEnd) || "Your text";
  const lines = source.split("\n");
  const alreadyApplied = lines.every((line) => action === "number" ? /^\d+\. /.test(line) : line.startsWith(prefix));
  const replacement = lines.map((line, index) => {
    if (alreadyApplied) return action === "number" ? line.replace(/^\d+\. /, "") : line.slice(prefix.length);
    const normalized = action === "heading" || action === "subheading" ? line.replace(/^#{1,6} /, "") : line;
    return (action === "number" ? `${index + 1}. ` : prefix) + normalized;
  }).join("\n");
  return { value: content.slice(0, lineStart) + replacement + content.slice(lineEnd), start: lineStart, end: lineStart + replacement.length };
}
