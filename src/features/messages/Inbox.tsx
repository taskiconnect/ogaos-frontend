"use client";
import { ArrowLeft, ChevronRight, Mail, MailOpen } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef } from "react";
import {
  DocumentView,
  formatMessageDate,
  formatShortDate,
  MessageButton,
  messageSnippet,
} from "./document";
import { useInbox } from "./useInbox";

/**
 * Messages list shows only the subject and a short preview. The full message
 * opens when the user clicks it (or arrives from the header bell with ?id=),
 * and opening an unread message marks it as read.
 */
export default function Inbox() {
  const { query, messages, unread, markRead } = useInbox();
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const openId = params.get("id");
  const open = openId ? messages.find((m) => m.id === openId) : undefined;

  const attempted = useRef(new Set<string>());
  useEffect(() => {
    // Mark as read once per message per visit, so a failed request is not retried in a loop.
    if (open && !open.read_at && !attempted.current.has(open.id)) {
      attempted.current.add(open.id);
      markRead(open.id);
    }
  }, [open, markRead]);

  const show = (id: string | null) =>
    router.push(id ? `${pathname}?id=${encodeURIComponent(id)}` : pathname, {
      scroll: true,
    });

  if (openId && open) {
    return (
      <main className="mx-auto max-w-3xl space-y-6 p-4 sm:p-8">
        <button
          type="button"
          onClick={() => show(null)}
          className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-4" />
          Back to messages
        </button>
        <article className="space-y-5 rounded-2xl border border-border bg-card p-5 sm:p-7 oga-card">
          <header className="space-y-1 border-b border-border pb-4">
            {open.label && (
              <p className="text-xs font-bold uppercase tracking-wider text-blue-500">{open.label}</p>
            )}
            <h1 className="text-2xl font-semibold">{open.subject}</h1>
            <p className="text-xs text-muted-foreground">
              From OgaOS · {formatMessageDate(open.created_at)}
            </p>
          </header>
          <DocumentView document={open.document} />
          <MessageButton label={open.button_label} url={open.button_url} />
        </article>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-3xl space-y-5 p-4 sm:p-8">
      <header>
        <h1 className="text-3xl font-semibold">Messages</h1>
        <p className="mt-2 text-muted-foreground">
          Updates and subscription notices from OgaOS.
          {unread > 0 && (
            <span className="ml-1 font-medium text-blue-400">
              {unread} unread
            </span>
          )}
        </p>
      </header>

      {query.isLoading && <p role="status">Loading messages…</p>}
      {query.isError && (
        <p role="alert">
          Messages could not be loaded.{" "}
          <button className="underline" onClick={() => query.refetch()}>
            Retry
          </button>
        </p>
      )}
      {openId && !open && !query.isLoading && (
        <p role="alert" className="rounded-xl border border-border p-4 text-sm">
          This message is no longer available.
        </p>
      )}
      {query.data?.length === 0 && (
        <div className="rounded-2xl border border-dashed border-border p-10 text-center text-muted-foreground">
          <Mail className="mx-auto mb-3 size-6" />
          No messages yet.
        </div>
      )}

      {messages.length > 0 && (
        <ul className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card oga-card">
          {messages.map((m) => {
            const isUnread = !m.read_at;
            return (
              <li key={m.id}>
                <button
                  type="button"
                  onClick={() => show(m.id)}
                  className="flex w-full items-start gap-4 p-4 text-left transition-colors hover:bg-muted/60 sm:p-5"
                >
                  <span className="mt-0.5 shrink-0">
                    {isUnread ? (
                      <Mail className="size-5 text-blue-400" aria-hidden />
                    ) : (
                      <MailOpen className="size-5 text-muted-foreground" aria-hidden />
                    )}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-baseline justify-between gap-3">
                      <span
                        className={`truncate ${isUnread ? "font-semibold" : "font-medium text-muted-foreground"}`}
                      >
                        {m.subject}
                      </span>
                      <span className="shrink-0 text-xs text-muted-foreground">
                        {formatShortDate(m.created_at)}
                      </span>
                    </span>
                    <span className="mt-1 line-clamp-2 block text-sm text-muted-foreground">
                      {messageSnippet(m.document)}
                    </span>
                  </span>
                  {isUnread && (
                    <span className="mt-2 size-2 shrink-0 rounded-full bg-blue-500" aria-label="Unread" />
                  )}
                  <ChevronRight className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden />
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </main>
  );
}
