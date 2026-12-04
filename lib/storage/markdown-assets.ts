import { unified } from "unified";
import remarkParse from "remark-parse";
import remarkGfm from "remark-gfm";
import type { Root, RootContent } from "mdast";

const parser = unified().use(remarkParse).use(remarkGfm);

type MarkdownAsset = { url: string; kind: "image" | "link" };

/** Use the same Markdown grammar as the article renderer, including references. */
export function markdownAssets(content: string): MarkdownAsset[] {
  const tree = parser.parse(content);
  const definitions = new Map<string, string>();
  const assets = new Map<string, MarkdownAsset>();
  const walk = (node: Root | RootContent, visit: (node: Root | RootContent) => void) => {
    visit(node);
    if ("children" in node) for (const child of node.children) walk(child, visit);
  };
  walk(tree, (node) => {
    if (node.type === "definition" && !definitions.has(node.identifier)) {
      definitions.set(node.identifier, node.url);
    }
  });
  walk(tree, (node) => {
    let url: string | undefined;
    let kind: MarkdownAsset["kind"];
    if (node.type === "image" || node.type === "link") {
      url = node.url;
      kind = node.type;
    } else if (node.type === "imageReference" || node.type === "linkReference") {
      url = definitions.get(node.identifier);
      kind = node.type === "imageReference" ? "image" : "link";
    } else return;
    if (url) assets.set(`${kind}:${url}`, { url, kind });
  });
  return [...assets.values()];
}

/** Query strings/fragments do not identify different stored objects. */
export function managedAssetUrl(value: string, publicBase: string | undefined): string | null {
  if (!publicBase) return null;
  try {
    const url = new URL(value);
    const base = new URL(publicBase);
    const prefix = `${base.pathname.replace(/\/$/, "")}/`;
    if (url.protocol !== "https:" || url.username || url.password || url.origin !== base.origin ||
      !decodeURIComponent(url.pathname).startsWith(decodeURIComponent(prefix))) return null;
    url.search = "";
    url.hash = "";
    return url.toString();
  } catch { return null; }
}

export function managedMarkdownAssets(content: string, publicBase: string | undefined): string[] {
  return [...new Set(markdownAssets(content).flatMap(({ url }) => {
    const managed = managedAssetUrl(url, publicBase);
    return managed ? [managed] : [];
  }))];
}
