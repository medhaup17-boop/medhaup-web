import ReactMarkdown, { type ExtraProps } from "react-markdown";
import remarkGfm from "remark-gfm";
import BlogImage from "@/components/ui/BlogImage";

function headingText(node: ExtraProps["node"]): string {
  if (!node) return "";
  return node.children.map((child) => {
    if (child.type === "text") return child.value;
    if (child.type === "element") return headingText(child);
    return "";
  }).join("");
}

export default function MarkdownContent({ content }: { content: string }) {
  const headingCounts = new Map<string, number>();
  const headingIds = new Map<number, string>();
  const usedHeadingIds = new Set<string>();
  const headingId = (node: ExtraProps["node"]) => {
    const offset = node?.position?.start.offset;
    if (offset !== undefined && headingIds.has(offset)) return headingIds.get(offset);
    const slug = headingText(node).toLowerCase().trim()
      .replace(/[^\p{L}\p{N}\p{M}\s-]/gu, "")
      .replace(/\s+/g, "-") || "section";
    let count = (headingCounts.get(slug) ?? 0) + 1;
    let id = `${slug}${count > 1 ? `-${count}` : ""}`;
    while (usedHeadingIds.has(id)) {
      count += 1;
      id = `${slug}-${count}`;
    }
    headingCounts.set(slug, count);
    usedHeadingIds.add(id);
    if (offset !== undefined) headingIds.set(offset, id);
    return id;
  };

  return (
    <div className="min-w-0 text-[15px] leading-[1.85] text-navy/80 [overflow-wrap:anywhere] sm:text-base [&_li>p]:mt-2 [&_li>ul]:mt-2 [&_li>ol]:mt-2 [&_li>ul]:mb-2 [&_li>ol]:mb-2">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        skipHtml
        components={{
          h1: ({ node, children }) => (
            <h2 id={headingId(node)} className="font-heading mt-10 scroll-mt-28 text-2xl font-extrabold leading-snug tracking-tight text-navy first:mt-0">
              {children}
            </h2>
          ),
          h2: ({ node, children }) => (
            <h2 id={headingId(node)} className="font-heading mt-10 scroll-mt-28 text-xl font-bold leading-snug tracking-tight text-navy first:mt-0 sm:text-2xl">
              {children}
            </h2>
          ),
          h3: ({ node, children }) => (
            <h3 id={headingId(node)} className="font-heading mt-8 scroll-mt-28 text-lg font-bold leading-snug text-navy">
              {children}
            </h3>
          ),
          h4: ({ node, children }) => <h4 id={headingId(node)} className="font-heading mt-7 scroll-mt-28 text-base font-bold text-navy sm:text-lg">{children}</h4>,
          h5: ({ node, children }) => <h5 id={headingId(node)} className="font-heading mt-6 scroll-mt-28 text-base font-bold text-navy">{children}</h5>,
          h6: ({ node, children }) => <h6 id={headingId(node)} className="font-heading mt-6 scroll-mt-28 text-sm font-bold text-navy">{children}</h6>,
          // Preserve deliberate line breaks in pasted text without guessing
          // which lines were intended to be headings, lists or table rows.
          p: ({ children }) => <p className="mt-5 whitespace-pre-line first:mt-0">{children}</p>,
          ul: ({ className, children }) => (
            <ul className={`mt-5 space-y-2 pl-6 marker:text-orange ${className === "contains-task-list" ? "list-none" : "list-disc"}`}>
              {children}
            </ul>
          ),
          ol: ({ children, start }) => (
            <ol start={start} className="mt-5 list-decimal space-y-2 pl-6 marker:font-semibold marker:text-orange">
              {children}
            </ol>
          ),
          li: ({ children, className }) => <li className={`whitespace-pre-line pl-1 ${className ?? ""}`}>{children}</li>,
          input: ({ checked }) => <input type="checkbox" checked={checked} disabled aria-label={checked ? "Completed task" : "Incomplete task"} className="mr-2 size-4 accent-orange align-middle" />,
          strong: ({ children }) => (
            <strong className="font-bold text-navy">{children}</strong>
          ),
          a: ({ href, children, title }) => (
            <a
              href={href}
              title={title}
              target={href && /^(?:https?:)?\/\//i.test(href) ? "_blank" : undefined}
              rel={href && /^(?:https?:)?\/\//i.test(href) ? "noopener noreferrer" : undefined}
              className="font-semibold text-orange underline decoration-orange/40 underline-offset-2 hover:decoration-orange"
            >
              {children}
            </a>
          ),
          blockquote: ({ children }) => (
            <blockquote className="mt-6 rounded-r-xl border-l-4 border-orange bg-orange/5 px-5 py-4 italic text-navy/75 [&>p:first-child]:mt-0">
              {children}
            </blockquote>
          ),
          table: ({ children }) => (
            <div tabIndex={0} role="region" aria-label="Article table; scroll horizontally if needed" className="mt-6 max-w-full overflow-x-auto rounded-xl border border-navy/10 focus-visible:outline-2 focus-visible:outline-orange">
              <table className="w-full border-collapse text-left text-sm">
                {children}
              </table>
            </div>
          ),
          thead: ({ children }) => (
            <thead className="bg-navy text-white">{children}</thead>
          ),
          th: ({ children, style }) => (
            <th style={style} scope="col" className="min-w-32 px-4 py-3 font-heading text-[13px] font-bold tracking-wide">
              {children}
            </th>
          ),
          td: ({ children, style }) => (
            <td style={style} className="border-t border-navy/10 px-4 py-3 align-top text-navy/75">
              {children}
            </td>
          ),
          tr: ({ children }) => (
            <tr className="even:bg-cream/60">{children}</tr>
          ),
          hr: () => <hr className="my-10 border-navy/10" />,
          pre: ({ children }) => (
            <pre tabIndex={0} className="my-6 max-w-full overflow-x-auto whitespace-pre rounded-xl bg-navy p-5 text-sm leading-7 text-white/90 [overflow-wrap:normal] focus-visible:outline-2 focus-visible:outline-orange [&>code]:block [&>code]:rounded-none [&>code]:bg-transparent [&>code]:p-0 [&>code]:text-inherit">
              {children}
            </pre>
          ),
          code: ({ children, className }) => (
            <code className={`rounded bg-navy/5 px-1.5 py-0.5 font-mono text-[0.875em] text-navy ${className ?? ""}`}>
              {children}
            </code>
          ),
          img: ({ src, alt, title }) => (
            <BlogImage
              src={typeof src === "string" ? src : ""}
              alt={alt ?? ""}
              caption={title}
              className="my-6"
              imageClassName="rounded-xl border border-navy/10"
            />
          ),
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}
