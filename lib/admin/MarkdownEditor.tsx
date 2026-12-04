"use client";

import { useDeferredValue, useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from "react";
import {
  Bold, Italic, Strikethrough, Heading2, Heading3, Quote, List, ListOrdered,
  ListTodo, Link2, ImagePlus, Code, SquareCode, Table2, Minus, Undo2, Redo2,
  UploadCloud, X, Loader2, PenLine, Eye, Columns2,
} from "lucide-react";
import clsx from "clsx";
import MarkdownContent from "@/components/ui/MarkdownContent";
import BlogImage from "@/components/ui/BlogImage";
import { articlePlainText } from "@/lib/article-content";
import { uploadAsset } from "@/lib/admin/api";
import {
  BLOG_IMAGE_ACCEPT, createImageMarkdown, createLinkMarkdown, formatMarkdown,
  replaceMarkdownSelection, validateBlogImageFile, type MarkdownAction, type TextEdit,
} from "@/lib/admin/markdown-editing";

type Props = {
  content: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  onUploadStateChange?: (uploading: boolean) => void;
};

const tools = [
  { action: "heading", label: "Section heading", Icon: Heading2 },
  { action: "subheading", label: "Subheading", Icon: Heading3 },
  { action: "bold", label: "Bold (Ctrl/⌘ B)", Icon: Bold },
  { action: "italic", label: "Italic (Ctrl/⌘ I)", Icon: Italic },
  { action: "strike", label: "Strikethrough", Icon: Strikethrough },
  { action: "quote", label: "Blockquote", Icon: Quote },
  { action: "bullet", label: "Bullet list", Icon: List },
  { action: "number", label: "Numbered list", Icon: ListOrdered },
  { action: "task", label: "Checklist", Icon: ListTodo },
  { action: "code", label: "Inline code", Icon: Code },
  { action: "codeblock", label: "Code block", Icon: SquareCode },
  { action: "table", label: "Table", Icon: Table2 },
  { action: "divider", label: "Divider", Icon: Minus },
] as const;

const fieldClass = "w-full rounded-lg border border-navy/15 bg-white px-3 py-2.5 text-sm text-navy outline-none focus:border-orange focus:ring-2 focus:ring-orange/15 disabled:opacity-60";
const buttonClass = "inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md text-navy/65 transition hover:bg-navy/5 hover:text-navy focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange disabled:cursor-not-allowed disabled:opacity-35";

export default function MarkdownEditor({ content, onChange, disabled = false, onUploadStateChange }: Props) {
  const id = useId();
  const textarea = useRef<HTMLTextAreaElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const firstPanelInput = useRef<HTMLInputElement>(null);
  const selection = useRef({ start: 0, end: 0 });
  const history = useRef<{ past: TextEdit[]; future: TextEdit[] }>({ past: [], future: [] });
  const lastTyping = useRef({ time: 0, cursor: -1 });
  const lastEmitted = useRef(content);
  const uploadingRef = useRef(false);
  const [historyAvailable, setHistoryAvailable] = useState({ past: false, future: false });
  const [mode, setMode] = useState<"write" | "split" | "preview">("write");
  const [panel, setPanel] = useState<"image" | "link" | null>(null);
  const [url, setUrl] = useState("");
  const [label, setLabel] = useState("");
  const [caption, setCaption] = useState("");
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [dragging, setDragging] = useState(false);
  const [showHelp, setShowHelp] = useState(false);
  const busy = disabled || uploading;
  const deferredContent = useDeferredValue(content);
  const { words, readMins } = useMemo(() => {
    const count = articlePlainText(deferredContent).split(/\s+/u).filter(Boolean).length;
    return { words: count, readMins: count ? Math.max(1, Math.ceil(count / 200)) : 0 };
  }, [deferredContent]);
  // Reuse the same preview subtree when only metadata or dialog fields change.
  const articlePreview = useMemo(() => deferredContent.trim()
    ? <MarkdownContent content={deferredContent} />
    : <div className="flex min-h-80 flex-col items-center justify-center gap-3 text-center text-navy/35"><Eye size={28} /><p className="text-sm">Your article preview will appear here.</p></div>,
  [deferredContent]);

  useEffect(() => {
    // Parent may restore another revision or replace the whole draft.
    if (content !== lastEmitted.current) {
      history.current = { past: [], future: [] };
      lastTyping.current = { time: 0, cursor: -1 };
      lastEmitted.current = content;
    }
  }, [content]);

  useEffect(() => {
    if (panel) firstPanelInput.current?.focus();
  }, [panel]);

  function rememberSelection() {
    const input = textarea.current;
    if (input) selection.current = { start: input.selectionStart, end: input.selectionEnd };
  }

  function focusSelection(start: number, end: number) {
    selection.current = { start, end };
    requestAnimationFrame(() => {
      textarea.current?.focus();
      textarea.current?.setSelectionRange(start, end);
    });
  }

  function commit(edit: TextEdit, typing = false, time = 0) {
    if (edit.value === content) return;
    const previous = selection.current;
    if (!typing || time - lastTyping.current.time > 750 || previous.start !== lastTyping.current.cursor || previous.start !== previous.end) {
      history.current.past.push({ value: content, ...previous });
      if (history.current.past.length > 100) history.current.past.shift();
    }
    history.current.future = [];
    lastTyping.current = { time: typing ? time : 0, cursor: edit.end };
    selection.current = { start: edit.start, end: edit.end };
    lastEmitted.current = edit.value;
    onChange(edit.value);
    setHistoryAvailable({ past: history.current.past.length > 0, future: false });
    if (!typing) focusSelection(edit.start, edit.end);
  }

  function travel(direction: "past" | "future") {
    if (busy) return;
    const edit = history.current[direction].pop();
    if (!edit) return;
    history.current[direction === "past" ? "future" : "past"].push({ value: content, ...selection.current });
    lastTyping.current = { time: 0, cursor: -1 };
    lastEmitted.current = edit.value;
    onChange(edit.value);
    setMode((current) => current === "preview" ? "write" : current);
    setHistoryAvailable({ past: history.current.past.length > 0, future: history.current.future.length > 0 });
    focusSelection(edit.start, edit.end);
  }

  function format(action: MarkdownAction) {
    if (busy || panel) return;
    setMode((current) => current === "preview" ? "write" : current);
    commit(formatMarkdown(content, selection.current.start, selection.current.end, action));
  }

  function openPanel(kind: "image" | "link") {
    if (busy) return;
    setMode((current) => current === "preview" ? "write" : current);
    setPanel(kind);
    setUrl("");
    setLabel(kind === "link" ? content.slice(selection.current.start, selection.current.end) : "");
    setCaption("");
    setError("");
  }

  function closePanel() {
    if (uploadingRef.current) return;
    setPanel(null);
    setError("");
    focusSelection(selection.current.start, selection.current.end);
  }

  async function uploadImage(file: File) {
    if (uploadingRef.current || disabled) return;
    try {
      validateBlogImageFile(file);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Choose a supported image.");
      return;
    }
    uploadingRef.current = true;
    setUploading(true);
    onUploadStateChange?.(true);
    setError("");
    try {
      const asset = await uploadAsset("blogs", "content", file);
      setUrl(asset.url);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Image upload failed. Please try again.");
    } finally {
      uploadingRef.current = false;
      setUploading(false);
      onUploadStateChange?.(false);
    }
  }

  function receiveImage(file: File) {
    if (busy) return;
    rememberSelection();
    openPanel("image");
    void uploadImage(file);
  }

  function insert() {
    if (busy) return;
    try {
      const markdown = panel === "image" ? createImageMarkdown(url, label, caption) : createLinkMarkdown(url, label);
      commit(replaceMarkdownSelection(content, selection.current.start, selection.current.end, markdown, panel === "image"));
      setPanel(null);
      setError("");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Check the link and try again.");
    }
  }

  function onKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (busy || panel || !(event.ctrlKey || event.metaKey) || event.altKey) return;
    const key = event.key.toLowerCase();
    if (!["b", "i", "k", "z", "y"].includes(key)) return;
    event.preventDefault();
    rememberSelection();
    if (key === "z") travel(event.shiftKey ? "future" : "past");
    else if (key === "y") travel("future");
    else if (key === "k") openPanel("link");
    else format(key === "b" ? "bold" : "italic");
  }

  return (
    <section aria-label="Article editor" className="overflow-hidden rounded-2xl border border-navy/15 bg-white shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-navy/10 px-4 py-3">
        <div>
          <label htmlFor={`${id}-body`} className="font-heading text-sm font-bold text-navy">Article body</label>
          <p className="mt-0.5 text-xs text-navy/45">Write with Markdown. Add images where your story needs them.</p>
        </div>
        <div className="flex rounded-lg bg-navy/5 p-1" aria-label="Editor view">
          {([
            { value: "write", label: "Write", Icon: PenLine },
            { value: "split", label: "Split", Icon: Columns2 },
            { value: "preview", label: "Preview", Icon: Eye },
          ] as const).map(({ value, label: text, Icon }) => (
            <button type="button" key={value} aria-pressed={mode === value} onClick={() => setMode(value)} className={clsx("flex items-center gap-1.5 rounded-md px-3 py-2 text-xs font-semibold focus-visible:outline-2 focus-visible:outline-orange", mode === value ? "bg-white text-navy shadow-sm" : "text-navy/50 hover:text-navy")}>
              <Icon size={14} aria-hidden="true" />{text}
            </button>
          ))}
        </div>
      </div>

      {mode !== "preview" && (
        <div role="toolbar" aria-label="Markdown formatting" className="flex flex-wrap items-center gap-0.5 border-b border-navy/10 bg-cream/35 px-3 py-2">
          {tools.map(({ action, label: text, Icon }) => (
            <button type="button" key={action} title={text} aria-label={text} disabled={busy || !!panel} className={buttonClass} onMouseDown={(event) => event.preventDefault()} onClick={() => format(action)}><Icon size={17} aria-hidden="true" /></button>
          ))}
          <span className="mx-1 h-5 border-l border-navy/15" />
          <button type="button" title="Insert link (Ctrl/⌘ K)" aria-label="Insert link" disabled={busy || !!panel} className={buttonClass} onMouseDown={(event) => event.preventDefault()} onClick={() => openPanel("link")}><Link2 size={17} aria-hidden="true" /></button>
          <button type="button" title="Insert image" aria-label="Insert image" disabled={busy || !!panel} className={buttonClass} onMouseDown={(event) => event.preventDefault()} onClick={() => openPanel("image")}><ImagePlus size={17} aria-hidden="true" /></button>
          <span className="mx-1 h-5 border-l border-navy/15" />
          <button type="button" title="Undo" aria-label="Undo" disabled={busy || !!panel || !historyAvailable.past} className={buttonClass} onMouseDown={(event) => event.preventDefault()} onClick={() => travel("past")}><Undo2 size={16} aria-hidden="true" /></button>
          <button type="button" title="Redo" aria-label="Redo" disabled={busy || !!panel || !historyAvailable.future} className={buttonClass} onMouseDown={(event) => event.preventDefault()} onClick={() => travel("future")}><Redo2 size={16} aria-hidden="true" /></button>
        </div>
      )}

      {panel && (
        <div role="dialog" aria-labelledby={`${id}-panel-title`} className="border-b border-orange/20 bg-orange/5 p-5" onKeyDown={(event) => {
          if (event.key === "Escape") { event.stopPropagation(); closePanel(); }
          if (event.key === "Enter" && event.target instanceof HTMLInputElement && event.target.type !== "file") { event.preventDefault(); insert(); }
        }}>
          <div className="mb-4 flex items-center justify-between">
            <h3 id={`${id}-panel-title`} className="font-heading text-sm font-bold text-navy">{panel === "image" ? "Add an image" : "Add a link"}</h3>
            <button type="button" aria-label="Close insert panel" onClick={closePanel} disabled={uploading} className={buttonClass}><X size={17} /></button>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="space-y-1.5 text-xs font-semibold text-navy/70">
              <span>{panel === "image" ? "Alt text · describe the image" : "Link text"}</span>
              <input ref={firstPanelInput} value={label} onChange={(event) => setLabel(event.target.value)} placeholder={panel === "image" ? "Students practising a nursing procedure" : "Official exam notice"} className={fieldClass} />
            </label>
            <label className="space-y-1.5 text-xs font-semibold text-navy/70">
              <span>{panel === "image" ? "Image URL" : "Destination URL"}</span>
              <input value={url} disabled={busy} onChange={(event) => setUrl(event.target.value)} placeholder="https://…" className={fieldClass} />
            </label>
            {panel === "image" && <>
              <label className="space-y-1.5 text-xs font-semibold text-navy/70"><span>Caption (optional)</span><input value={caption} onChange={(event) => setCaption(event.target.value)} placeholder="A short caption or image credit" className={fieldClass} /></label>
              <div className="flex flex-col justify-end gap-1.5">
                <button type="button" disabled={busy} onClick={() => fileInput.current?.click()} className="flex min-h-11 items-center justify-center gap-2 rounded-lg border border-dashed border-orange/40 bg-white px-4 py-2 text-sm font-semibold text-orange disabled:opacity-50">{uploading ? <Loader2 size={17} className="animate-spin" /> : <UploadCloud size={17} />}{uploading ? "Uploading image…" : "Upload from computer"}</button>
                <p className="text-xs text-navy/45">JPEG, PNG, WebP or GIF · up to 8 MB. GIFs become still images.</p>
              </div>
            </>}
          </div>
          {panel === "image" && url && !uploading && <div className="mt-4 flex flex-wrap items-center gap-4">
            <BlogImage src={url} alt={label || "Selected article image"} className="max-w-60" imageClassName="max-h-32 rounded-lg object-contain" />
            <p className="text-xs text-navy/60">Add alt text, then insert the image into the article.</p>
          </div>}
          {error && <p role="alert" className="mt-3 text-sm text-red-700">{error}</p>}
          <div className="mt-4 flex justify-end gap-2">
            <button type="button" onClick={closePanel} disabled={uploading} className="rounded-lg px-4 py-2 text-sm font-semibold text-navy/60 hover:bg-navy/5 disabled:opacity-50">Cancel</button>
            <button type="button" onClick={insert} disabled={busy} className="rounded-lg bg-orange px-4 py-2 text-sm font-semibold text-white hover:bg-orange/90 disabled:opacity-50">Insert {panel}</button>
          </div>
        </div>
      )}

      <input ref={fileInput} type="file" accept={BLOG_IMAGE_ACCEPT} className="hidden" aria-label="Choose article image" onChange={(event) => { const file = event.target.files?.[0]; event.target.value = ""; if (file) void uploadImage(file); }} />
      <div className={clsx("grid min-w-0", mode === "split" && "lg:grid-cols-2")}>
        {mode !== "preview" && <div className={clsx("relative min-w-0", mode === "split" && "border-b border-navy/10 lg:border-r lg:border-b-0")}>
          {mode === "split" && <p className="border-b border-navy/5 px-5 py-2 text-[10px] font-bold tracking-widest text-navy/35 uppercase">Markdown</p>}
          <textarea
            ref={textarea} id={`${id}-body`} value={content} readOnly={busy || !!panel}
            spellCheck aria-describedby={`${id}-hint`} aria-label="Article Markdown"
            onSelect={rememberSelection} onClick={rememberSelection} onKeyUp={rememberSelection}
            onChange={(event) => commit({ value: event.target.value, start: event.target.selectionStart, end: event.target.selectionEnd }, true, event.timeStamp)}
            onKeyDown={onKeyDown}
            onPaste={(event) => { const file = Array.from(event.clipboardData.files).find((item) => item.type.startsWith("image/")); if (file) { event.preventDefault(); receiveImage(file); } }}
            onDragOver={(event) => { if (event.dataTransfer.types.includes("Files")) { event.preventDefault(); if (!busy) setDragging(true); } }}
            onDragLeave={() => setDragging(false)}
            onDrop={(event) => { setDragging(false); if (event.dataTransfer.files.length) { event.preventDefault(); const file = event.dataTransfer.files[0]; receiveImage(file); } }}
            placeholder={"Start your story here…\n\n## Your first section\n\nWrite a paragraph, add a list, or drop an image into the editor."}
            className={clsx("block min-h-[520px] w-full resize-y border-0 bg-transparent px-5 py-6 font-mono text-sm leading-7 text-navy/85 outline-none placeholder:text-navy/30 focus:bg-orange/[0.015] sm:px-7", dragging && "bg-orange/5 ring-2 ring-orange ring-inset", busy && "opacity-60")}
          />
          {dragging && <span className="pointer-events-none absolute inset-x-5 top-5 rounded-lg bg-orange p-3 text-center text-sm font-semibold text-white">Drop your image to upload and add alt text</span>}
        </div>}
        {mode !== "write" && <div className="min-w-0" aria-label="Article preview" aria-busy={deferredContent !== content}>
          {mode === "split" && <p className="border-b border-navy/5 px-5 py-2 text-[10px] font-bold tracking-widest text-navy/35 uppercase">Live preview</p>}
          <div className="min-h-[520px] px-5 py-6 sm:px-7">
            {articlePreview}
          </div>
        </div>}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-navy/10 bg-cream/25 px-4 py-3 text-xs text-navy/45">
        <p id={`${id}-hint`}>{words.toLocaleString()} words <span className="mx-1.5">·</span> {readMins} min read <span className="mx-1.5">·</span> Drop or paste an image</p>
        <button type="button" onClick={() => setShowHelp(!showHelp)} aria-expanded={showHelp} aria-controls={`${id}-help`} className="font-semibold text-navy/60 underline decoration-navy/20 underline-offset-4">Markdown guide</button>
      </div>
      {showHelp && <div id={`${id}-help`} className="grid gap-3 border-t border-navy/10 px-5 py-4 text-xs text-navy/65 sm:grid-cols-2">
        <p><code>## Heading</code> starts a section. Use <code>###</code> for a subheading.</p>
        <p><code>**Bold**</code>, <code>*italic*</code> and <code>~~strikethrough~~</code> style text.</p>
        <p>Separate paragraphs with a blank line. Use <code>- </code> for a list and <code>&gt; </code> for a quote.</p>
        <p>Use Insert image to upload, add alt text and an optional caption. Preview uses the public article renderer.</p>
      </div>}
    </section>
  );
}
