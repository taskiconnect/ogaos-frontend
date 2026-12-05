"use client";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { inboxMessages, markRead, type InboxMessage } from "./api";

export const INBOX_KEY = ["messages"] as const;

/**
 * Shared inbox state for the Messages page and the header bell. Both read the
 * same cache, so opening a message lowers the bell count immediately.
 */
export function useInbox() {
  const qc = useQueryClient();
  const query = useQuery({
    queryKey: INBOX_KEY,
    queryFn: inboxMessages,
    refetchInterval: 60_000, // pick up new messages while the dashboard is open
    refetchOnWindowFocus: true,
  });

  const read = useMutation({
    mutationFn: markRead,
    onMutate: async (id: string) => {
      await qc.cancelQueries({ queryKey: INBOX_KEY });
      const previous = qc.getQueryData<InboxMessage[]>(INBOX_KEY);
      qc.setQueryData<InboxMessage[]>(INBOX_KEY, (list) =>
        list?.map((m) =>
          m.id === id && !m.read_at ? { ...m, read_at: new Date().toISOString() } : m,
        ),
      );
      return { previous };
    },
    onError: (_err, _id, ctx) => {
      if (ctx?.previous) qc.setQueryData(INBOX_KEY, ctx.previous);
    },
    onSettled: () => qc.invalidateQueries({ queryKey: INBOX_KEY }),
  });

  const messages = query.data ?? [];
  const unread = messages.filter((m) => !m.read_at).length;
  return { query, messages, unread, markRead: read.mutate, read };
}
