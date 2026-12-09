export type Run = {
  text: string;
  bold?: boolean;
  italic?: boolean;
  underline?: boolean;
  strike?: boolean;
  link?: string;
};
export type Block = {
  kind: "paragraph" | "heading" | "quote" | "bullet";
  runs: Run[];
};
export type MessageDocument = Block[];
export function safeLink(value: string) {
  try {
    const u = new URL(value);
    return (
      u.protocol === "https:" && !!u.hostname && !u.username && !u.password
    );
  } catch {
    return false;
  }
}
export function DocumentView({ document }: { document: MessageDocument }) {
  return (
    <div className="space-y-4 break-words leading-7">
      {document.map((b, i) => (
        <div
          key={i}
          className={
            b.kind === "heading"
              ? "text-xl font-semibold"
              : b.kind === "quote"
                ? "border-l-4 border-blue-400 pl-4"
                : ""
          }
        >
          {b.kind === "bullet" && "• "}
          {b.runs.map((r, j) => {
            const text = (
              <span
                className="whitespace-pre-wrap"
                style={{
                  fontWeight: r.bold ? 700 : undefined,
                  fontStyle: r.italic ? "italic" : undefined,
                  textDecoration: [
                    r.underline ? "underline" : "",
                    r.strike ? "line-through" : "",
                  ].join(" "),
                }}
              >
                {r.text}
              </span>
            );
            return r.link && safeLink(r.link) ? (
              <a
                key={j}
                href={r.link}
                target="_blank"
                rel="noopener noreferrer"
                className="text-blue-500 underline"
              >
                {text}
              </a>
            ) : (
              <span key={j}>{text}</span>
            );
          })}
        </div>
      ))}
    </div>
  );
}
/** The call-to-action button on a message, when it has one. */
export function MessageButton({ label, url }: { label?: string; url?: string }) {
  if (!label || !url || !safeLink(url)) return null;
  let internal = "";
  try {
    const u = new URL(url);
    if (typeof window !== "undefined" && u.origin === window.location.origin) internal = u.pathname + u.search;
  } catch {
    return null;
  }
  return (
    <a
      href={internal || url}
      target={internal ? undefined : "_blank"}
      rel={internal ? undefined : "noopener noreferrer"}
      className="inline-flex min-h-11 items-center justify-center rounded-xl bg-blue-600 px-5 text-sm font-semibold text-white hover:bg-blue-700"
    >
      {label}
    </a>
  );
}
export function formatMessageDate(value: string) {
  const date = new Date(
    value.replace(" ", "T").replace(/([+-]\d{2})$/, "$1:00"),
  );
  return Number.isNaN(date.getTime())
    ? "Date unavailable"
    : date.toLocaleString("en-NG");
}

/** Plain text of a message, for previews. Formatting is dropped. */
export function documentToPlainText(document: MessageDocument) {
  return document
    .map((b) => b.runs.map((r) => r.text).join(""))
    .join(" ")
    .replace(/\s+/g, " ")
    .trim();
}

/** A one- or two-line teaser; the full message is shown only when opened. */
export function messageSnippet(document: MessageDocument, max = 140) {
  const text = documentToPlainText(document);
  return text.length > max ? `${text.slice(0, max).trimEnd()}…` : text;
}

/** Short relative date for lists ("Just now", "3h ago", "12 Nov"). */
export function formatShortDate(value: string) {
  const date = new Date(value.replace(" ", "T").replace(/([+-]\d{2})$/, "$1:00"));
  if (Number.isNaN(date.getTime())) return "";
  const diff = Date.now() - date.getTime();
  const minutes = Math.floor(diff / 60000);
  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  return date.toLocaleDateString("en-NG", { day: "numeric", month: "short" });
}
