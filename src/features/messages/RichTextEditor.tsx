"use client";
import {
  Bold,
  Heading2,
  Italic,
  Link2,
  Link2Off,
  List,
  Pilcrow,
  Quote,
  Redo2,
  RemoveFormatting,
  Strikethrough,
  Underline,
  Undo2,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import type { Block, Run } from "./document";
import { safeLink } from "./document";

/**
 * Word-processor style editor for admin messages.
 *
 * Admins type and format directly (toolbar or Ctrl/Cmd+B, I, U, K). The
 * content is converted to the backend's message document format (paragraph,
 * heading, quote and bullet blocks; bold, italic, underline, strike and link
 * runs), so nothing else in the messaging pipeline changes.
 */

type Kind = Block["kind"];
type Marks = Omit<Run, "text">;

const BLOCK_TAGS = new Set([
  "P", "DIV", "H1", "H2", "H3", "H4", "H5", "H6", "BLOCKQUOTE", "UL", "OL", "LI",
]);

function marksFor(el: HTMLElement, inherited: Marks): Marks {
  const m: Marks = { ...inherited };
  const tag = el.tagName;
  if (tag === "B" || tag === "STRONG") m.bold = true;
  if (tag === "I" || tag === "EM") m.italic = true;
  if (tag === "U") m.underline = true;
  if (tag === "S" || tag === "STRIKE" || tag === "DEL") m.strike = true;
  if (tag === "A") {
    const href = el.getAttribute("href") ?? "";
    if (href) m.link = href;
  }
  const st = el.style;
  if (st) {
    if (st.fontWeight === "bold" || Number(st.fontWeight) >= 600) m.bold = true;
    if (st.fontStyle === "italic") m.italic = true;
    const deco = `${st.textDecoration} ${st.textDecorationLine}`;
    if (deco.includes("underline")) m.underline = true;
    if (deco.includes("line-through")) m.strike = true;
  }
  return m;
}

function collectInline(node: Node, marks: Marks, runs: Run[]) {
  if (node.nodeType === Node.TEXT_NODE) {
    const text = (node.textContent ?? "").replace(/ /g, " ").replace(/​/g, "");
    if (text) runs.push({ text, ...marks });
    return;
  }
  if (!(node instanceof HTMLElement)) return;
  if (node.tagName === "BR") {
    runs.push({ text: "\n", ...marks });
    return;
  }
  const next = marksFor(node, marks);
  node.childNodes.forEach((c) => collectInline(c, next, runs));
}

const sameMarks = (a: Run, b: Run) =>
  !!a.bold === !!b.bold &&
  !!a.italic === !!b.italic &&
  !!a.underline === !!b.underline &&
  !!a.strike === !!b.strike &&
  (a.link ?? "") === (b.link ?? "");

function finalize(kind: Kind, runs: Run[]): Block | null {
  const merged: Run[] = [];
  for (const r of runs) {
    const last = merged[merged.length - 1];
    if (last && sameMarks(last, r)) last.text += r.text;
    else merged.push({ ...r });
  }
  // Browsers add a trailing <br> to keep empty lines open; drop it.
  while (merged.length && /^\n*$/.test(merged[merged.length - 1].text)) merged.pop();
  if (merged.length) merged[merged.length - 1].text = merged[merged.length - 1].text.replace(/\n+$/, "");
  if (!merged.some((r) => r.text.trim())) return null;
  // Only send the marks that are on, matching the backend's omitempty fields.
  return {
    kind,
    runs: merged.map((r) => {
      const run: Run = { text: r.text };
      if (r.bold) run.bold = true;
      if (r.italic) run.italic = true;
      if (r.underline) run.underline = true;
      if (r.strike) run.strike = true;
      if (r.link) run.link = r.link;
      return run;
    }),
  };
}

function walk(el: Element, kind: Kind, out: Block[]) {
  let runs: Run[] = [];
  const flush = () => {
    const b = finalize(kind, runs);
    if (b) out.push(b);
    runs = [];
  };
  el.childNodes.forEach((child) => {
    if (child instanceof HTMLElement && BLOCK_TAGS.has(child.tagName)) {
      flush();
      const t = child.tagName;
      const childKind: Kind = /^H[1-6]$/.test(t)
        ? "heading"
        : t === "BLOCKQUOTE"
          ? "quote"
          : t === "LI"
            ? "bullet"
            : kind; // P, DIV, UL, OL inherit (a paragraph inside a quote stays a quote)
      walk(child, childKind, out);
    } else {
      collectInline(child, {}, runs);
    }
  });
  flush();
}

export function htmlToBlocks(root: HTMLElement): Block[] {
  const out: Block[] = [];
  walk(root, "paragraph", out);
  return out;
}

const escapeHtml = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export function blocksToHtml(blocks: Block[]): string {
  const html: string[] = [];
  let list: string[] = [];
  const closeList = () => {
    if (list.length) html.push(`<ul>${list.join("")}</ul>`);
    list = [];
  };
  for (const b of blocks) {
    const inner = b.runs
      .map((r) => {
        let v = escapeHtml(r.text).replace(/\n/g, "<br>");
        if (r.bold) v = `<strong>${v}</strong>`;
        if (r.italic) v = `<em>${v}</em>`;
        if (r.underline) v = `<u>${v}</u>`;
        if (r.strike) v = `<s>${v}</s>`;
        if (r.link && safeLink(r.link)) v = `<a href="${escapeHtml(r.link)}">${v}</a>`;
        return v;
      })
      .join("") || "<br>";
    if (b.kind === "bullet") {
      list.push(`<li>${inner}</li>`);
      continue;
    }
    closeList();
    const tag = b.kind === "heading" ? "h2" : b.kind === "quote" ? "blockquote" : "p";
    html.push(`<${tag}>${inner}</${tag}>`);
  }
  closeList();
  return html.join("") || "<p><br></p>";
}

type State = {
  bold: boolean;
  italic: boolean;
  underline: boolean;
  strikeThrough: boolean;
  block: string;
  list: boolean;
  link: boolean;
};
const EMPTY_STATE: State = {
  bold: false, italic: false, underline: false, strikeThrough: false, block: "p", list: false, link: false,
};

function ToolButton({
  label, active, onClick, children, disabled,
}: {
  label: string; active?: boolean; onClick: () => void; children: React.ReactNode; disabled?: boolean;
}) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      aria-pressed={active}
      disabled={disabled}
      onMouseDown={(e) => e.preventDefault()} // keep the text selection
      onClick={onClick}
      className={`grid size-8 place-items-center rounded-md transition-colors disabled:opacity-40 ${
        active ? "bg-blue-600 text-white" : "text-muted-foreground hover:bg-muted hover:text-foreground"
      }`}
    >
      {children}
    </button>
  );
}

function Sep() {
  return <span className="mx-1 h-5 w-px bg-border" aria-hidden />;
}

function exec(command: string, value?: string) {
  // execCommand is deprecated but remains the only cross-browser way to edit
  // a contentEditable selection without a third-party editor.
  document.execCommand(command, false, value);
}

export default function RichTextEditor({
  onChange,
  resetSignal,
  initial,
  disabled,
}: {
  onChange: (blocks: Block[]) => void;
  /** Increment to clear the editor (for example after sending). */
  resetSignal?: number;
  initial?: Block[];
  disabled?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const savedRange = useRef<Range | null>(null);
  const [state, setState] = useState<State>(EMPTY_STATE);
  const [empty, setEmpty] = useState(true);
  const [linkOpen, setLinkOpen] = useState(false);
  const [linkValue, setLinkValue] = useState("");
  const [linkError, setLinkError] = useState("");

  const emit = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    const blocks = htmlToBlocks(el);
    setEmpty(blocks.length === 0);
    onChange(blocks);
  }, [onChange]);

  const refreshState = useCallback(() => {
    const el = ref.current;
    const sel = window.getSelection();
    if (!el || !sel || !sel.anchorNode || !el.contains(sel.anchorNode)) return;
    let node: Node | null = sel.anchorNode;
    let inLink = false;
    while (node && node !== el) {
      if (node instanceof HTMLElement && node.tagName === "A") inLink = true;
      node = node.parentNode;
    }
    setState({
      bold: document.queryCommandState("bold"),
      italic: document.queryCommandState("italic"),
      underline: document.queryCommandState("underline"),
      strikeThrough: document.queryCommandState("strikeThrough"),
      block: String(document.queryCommandValue("formatBlock") || "p").toLowerCase(),
      list: document.queryCommandState("insertUnorderedList"),
      link: inLink,
    });
  }, []);

  // Initial content and reset.
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.innerHTML = initial?.length ? blocksToHtml(initial) : "<p><br></p>";
    emit();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only on mount and explicit reset
  }, [resetSignal]);

  useEffect(() => {
    document.addEventListener("selectionchange", refreshState);
    return () => document.removeEventListener("selectionchange", refreshState);
  }, [refreshState]);

  const run = (command: string, value?: string) => {
    if (disabled) return;
    ref.current?.focus();
    exec("styleWithCSS", "false");
    exec("defaultParagraphSeparator", "p");
    exec(command, value);
    emit();
    refreshState();
  };

  const toggleBlock = (tag: "h2" | "blockquote") => {
    if (state.list) run("insertUnorderedList"); // leave the list first
    run("formatBlock", state.block === tag ? "<p>" : `<${tag}>`);
  };

  const openLink = () => {
    const sel = window.getSelection();
    if (sel && sel.rangeCount && ref.current?.contains(sel.anchorNode)) {
      savedRange.current = sel.getRangeAt(0).cloneRange();
    }
    setLinkValue("https://");
    setLinkError("");
    setLinkOpen(true);
  };

  const applyLink = () => {
    let url = linkValue.trim();
    if (url && !/^[a-z]+:\/\//i.test(url)) url = `https://${url}`;
    if (!safeLink(url)) {
      setLinkError("Enter a secure web link that starts with https://");
      return;
    }
    ref.current?.focus();
    const sel = window.getSelection();
    if (savedRange.current && sel) {
      sel.removeAllRanges();
      sel.addRange(savedRange.current);
    }
    if (!sel || sel.isCollapsed) {
      exec("insertHTML", `<a href="${escapeHtml(url)}">${escapeHtml(url)}</a>`);
    } else {
      exec("createLink", url);
    }
    setLinkOpen(false);
    emit();
    refreshState();
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
      e.preventDefault();
      openLink();
    }
  };

  // Paste as plain text so formatting from Word, websites or WhatsApp does not
  // bring in styles the message format cannot represent.
  const onPaste = (e: React.ClipboardEvent) => {
    e.preventDefault();
    exec("insertText", e.clipboardData.getData("text/plain"));
    emit();
  };

  const mod = "Ctrl/⌘+";

  return (
    <div className="overflow-hidden rounded-xl border border-border bg-background focus-within:ring-2 focus-within:ring-blue-500/40">
      <div role="toolbar" aria-label="Formatting" className="flex flex-wrap items-center gap-0.5 border-b border-border bg-muted/30 p-1.5">
        <ToolButton disabled={disabled} label={`Undo (${mod}Z)`} onClick={() => run("undo")}><Undo2 className="size-4" /></ToolButton>
        <ToolButton disabled={disabled} label={`Redo (${mod}Shift+Z)`} onClick={() => run("redo")}><Redo2 className="size-4" /></ToolButton>
        <Sep />
        <ToolButton disabled={disabled} label="Normal text" active={!state.list && (state.block === "p" || state.block === "div" || state.block === "")} onClick={() => { if (state.list) run("insertUnorderedList"); run("formatBlock", "<p>"); }}>
          <Pilcrow className="size-4" />
        </ToolButton>
        <ToolButton disabled={disabled} label="Heading" active={state.block === "h2"} onClick={() => toggleBlock("h2")}><Heading2 className="size-4" /></ToolButton>
        <ToolButton disabled={disabled} label="Quote" active={state.block === "blockquote"} onClick={() => toggleBlock("blockquote")}><Quote className="size-4" /></ToolButton>
        <ToolButton disabled={disabled} label="Bullet list" active={state.list} onClick={() => run("insertUnorderedList")}><List className="size-4" /></ToolButton>
        <Sep />
        <ToolButton disabled={disabled} label={`Bold (${mod}B)`} active={state.bold} onClick={() => run("bold")}><Bold className="size-4" /></ToolButton>
        <ToolButton disabled={disabled} label={`Italic (${mod}I)`} active={state.italic} onClick={() => run("italic")}><Italic className="size-4" /></ToolButton>
        <ToolButton disabled={disabled} label={`Underline (${mod}U)`} active={state.underline} onClick={() => run("underline")}><Underline className="size-4" /></ToolButton>
        <ToolButton disabled={disabled} label="Strikethrough" active={state.strikeThrough} onClick={() => run("strikeThrough")}><Strikethrough className="size-4" /></ToolButton>
        <Sep />
        <ToolButton disabled={disabled} label={`Add link (${mod}K)`} active={state.link} onClick={openLink}><Link2 className="size-4" /></ToolButton>
        <ToolButton label="Remove link" disabled={disabled || !state.link} onClick={() => run("unlink")}><Link2Off className="size-4" /></ToolButton>
        <ToolButton disabled={disabled} label="Clear formatting" onClick={() => { run("removeFormat"); run("unlink"); }}><RemoveFormatting className="size-4" /></ToolButton>
      </div>

      {linkOpen && (
        <div className="flex flex-wrap items-start gap-2 border-b border-border bg-muted/20 p-2">
          <div className="min-w-56 flex-1">
            <input
              autoFocus
              aria-label="Link address"
              value={linkValue}
              onChange={(e) => { setLinkValue(e.target.value); setLinkError(""); }}
              onKeyDown={(e) => {
                if (e.key === "Enter") { e.preventDefault(); applyLink(); }
                if (e.key === "Escape") { e.preventDefault(); setLinkOpen(false); ref.current?.focus(); }
              }}
              className="w-full rounded-lg border border-border bg-background px-3 py-1.5 text-sm"
              placeholder="https://example.com"
            />
            {linkError && <p role="alert" className="mt-1 text-xs text-red-500">{linkError}</p>}
          </div>
          <button type="button" onClick={applyLink} className="rounded-lg bg-blue-600 px-3 py-1.5 text-sm font-medium text-white">
            Apply
          </button>
          <button type="button" onClick={() => { setLinkOpen(false); ref.current?.focus(); }} className="rounded-lg border border-border px-3 py-1.5 text-sm">
            Cancel
          </button>
        </div>
      )}

      <div className="relative">
        {empty && (
          <p className="pointer-events-none absolute left-4 top-3 text-muted-foreground" aria-hidden>
            Write your message…
          </p>
        )}
        <div
          ref={ref}
          role="textbox"
          aria-multiline="true"
          aria-label="Message content"
          contentEditable={!disabled}
          suppressContentEditableWarning
          onInput={emit}
          onKeyDown={onKeyDown}
          onPaste={onPaste}
          onKeyUp={refreshState}
          onMouseUp={refreshState}
          className="min-h-56 max-h-[32rem] overflow-y-auto px-4 py-3 leading-7 outline-none [&_a]:text-blue-500 [&_a]:underline [&_blockquote]:my-2 [&_blockquote]:border-l-4 [&_blockquote]:border-blue-400 [&_blockquote]:pl-4 [&_h2]:my-2 [&_h2]:text-xl [&_h2]:font-semibold [&_p]:my-1 [&_ul]:my-1 [&_ul]:list-disc [&_ul]:pl-6"
        />
      </div>
    </div>
  );
}
