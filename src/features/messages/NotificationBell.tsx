"use client";
import { Bell } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { latestUnseenReport, naira } from "@/lib/api/reports";
import { useEntitlements } from "@/lib/hooks/useEntitlements";
import { useAuthStore } from "@/stores/authStore";
import { useQuery } from "@tanstack/react-query";
import { FileBarChart } from "lucide-react";
import { formatShortDate, messageSnippet } from "./document";
import { useInbox } from "./useInbox";

/** Header bell: unread count badge plus the latest messages. */
export default function NotificationBell() {
  const { messages, unread: unreadMessages, query } = useInbox();
  const router = useRouter();
  const role = useAuthStore((s) => s.user?.role);
  const ent = useEntitlements();
  const report = useQuery({
    queryKey: ["report-unseen"],
    queryFn: latestUnseenReport,
    enabled: role === "owner" && ent.has("business_reports"),
    staleTime: 5 * 60_000,
  });
  const newReport = report.data ?? null;
  const unread = unreadMessages + (newReport ? 1 : 0);
  const latest = messages.slice(0, newReport ? 4 : 5);
  const badge = unread > 9 ? "9+" : String(unread);

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={unread ? `Notifications: ${unread} unread` : "Notifications"}
        className="relative grid size-9 place-items-center rounded-xl border border-border text-muted-foreground outline-none transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-blue-500"
      >
        <Bell className="size-4" />
        {unread > 0 && (
          <span className="absolute -right-1.5 -top-1.5 grid h-5 min-w-5 place-items-center rounded-full bg-red-500 px-1 text-[10px] font-bold leading-none text-white ring-2 ring-background">
            {badge}
          </span>
        )}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" sideOffset={8} className="w-80 p-0">
        <DropdownMenuLabel className="flex items-center justify-between px-4 py-3">
          <span className="font-semibold">Notifications</span>
          {unread > 0 && (
            <span className="text-xs font-normal text-blue-400">{unread} unread</span>
          )}
        </DropdownMenuLabel>
        <DropdownMenuSeparator className="m-0" />
        {query.isLoading && (
          <p role="status" className="px-4 py-6 text-center text-sm text-muted-foreground">
            Loading…
          </p>
        )}
        {query.isError && (
          <p role="alert" className="px-4 py-6 text-center text-sm text-muted-foreground">
            Notifications could not be loaded.
          </p>
        )}
        {!query.isLoading && !query.isError && latest.length === 0 && !newReport && (
          <p className="px-4 py-6 text-center text-sm text-muted-foreground">
            You have no messages yet.
          </p>
        )}
        <div className="max-h-96 overflow-y-auto">
          {newReport && (
            <DropdownMenuItem
              onSelect={() => router.push(`/dashboard/reports/${newReport.id}`)}
              className="flex cursor-pointer items-start gap-3 rounded-none px-4 py-3"
            >
              <FileBarChart className="mt-0.5 size-4 shrink-0 text-blue-400" aria-hidden />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold">
                  Your {newReport.period_type} summary is ready
                </span>
                <span className="mt-0.5 line-clamp-1 block text-xs text-muted-foreground">
                  {newReport.label} · {naira(newReport.sales_total)} in sales
                </span>
              </span>
            </DropdownMenuItem>
          )}
          {latest.map((m) => (
            <DropdownMenuItem
              key={m.id}
              onSelect={() => router.push(`/dashboard/messages?id=${encodeURIComponent(m.id)}`)}
              className="flex cursor-pointer items-start gap-3 rounded-none px-4 py-3"
            >
              <span
                className={`mt-1.5 size-2 shrink-0 rounded-full ${m.read_at ? "bg-transparent" : "bg-blue-500"}`}
                aria-hidden
              />
              <span className="min-w-0 flex-1">
                <span className="flex items-baseline justify-between gap-2">
                  <span className={`truncate text-sm ${m.read_at ? "" : "font-semibold"}`}>
                    {m.subject}
                  </span>
                  <span className="shrink-0 text-[10px] text-muted-foreground">
                    {formatShortDate(m.created_at)}
                  </span>
                </span>
                <span className="mt-0.5 line-clamp-1 block text-xs text-muted-foreground">
                  {messageSnippet(m.document, 80)}
                </span>
              </span>
            </DropdownMenuItem>
          ))}
        </div>
        <DropdownMenuSeparator className="m-0" />
        <Link
          href="/dashboard/messages"
          className="block px-4 py-3 text-center text-sm font-medium text-blue-400 hover:bg-muted"
        >
          View all messages
        </Link>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
