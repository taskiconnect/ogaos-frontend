import admin from "@/lib/api/adminClient";
import api from "@/lib/api/client";
import type { MessageDocument } from "./document";
export type Recipient = {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
};
export type Sender = "support" | "customer" | "noreply";
export type MessageDesign = {
  label: string; // small blue line above the headline
  subject: string;
  document: MessageDocument;
  button_label: string;
  button_url: string; // "/dashboard/..." for an OgaOS page, or https://
  sender: Sender;
};
export type MessagePayload = MessageDesign & {
  user_ids: string[];
  all: boolean;
  audience: string;
  template_id?: string | null;
  in_app: boolean; // inbox and notification bell
  popup: boolean; // in-app message also opens as a pop-up
  email: boolean;
};
export type AudiencePreview = {
  count: number;
  confirmation: string;
  sample?: { email: string; subject: string; from: string; html: string };
};
export type TemplateCategory = "subscriptions" | "growth" | "account" | "announcements";
export type EmailTemplate = MessageDesign & {
  id: string;
  key: string | null;
  name: string;
  category: TemplateCategory;
  description: string;
  audience: string;
  is_builtin: boolean;
  updated_at: string;
};
export type TemplateInput = MessageDesign & {
  name: string;
  category: TemplateCategory;
  description: string;
  audience: string;
};
export type Placeholder = { key: string; meaning: string };
export async function emailTemplates() {
  const res = (
    await admin.get<{ data: EmailTemplate[] | null; placeholders: Placeholder[] | null }>(
      "/api/admin/email-templates",
    )
  ).data;
  return { templates: res.data ?? [], placeholders: res.placeholders ?? [] };
}
export async function createTemplate(input: TemplateInput) {
  return (await admin.post<{ data: { id: string } }>("/api/admin/email-templates", input)).data.data;
}
export async function updateTemplate(id: string, input: TemplateInput) {
  return (
    await admin.put<{ data: { id: string } }>(
      `/api/admin/email-templates/${encodeURIComponent(id)}`,
      input,
    )
  ).data.data;
}
export async function deleteTemplate(id: string) {
  await admin.delete(`/api/admin/email-templates/${encodeURIComponent(id)}`);
}
export type SentMessage = {
  id: string;
  subject: string;
  created_at: string;
  recipients: number;
  read_count: number;
  in_app?: boolean;
  popup?: boolean;
  email?: boolean;
  sender?: Sender;
  audience?: string;
};
export type InboxMessage = {
  id: string;
  subject: string;
  document: MessageDocument;
  created_at: string;
  read_at: string | null;
  popup?: boolean;
  label?: string;
  button_label?: string;
  button_url?: string;
};
export async function findRecipients(q: string) {
  return (
    (
      await admin.get<{ data: Recipient[] | null }>(
        "/api/admin/messages/recipients",
        { params: { q } },
      )
    ).data.data ?? []
  );
}
export async function previewMessage(payload: MessagePayload) {
  return (
    await admin.post<{ data: AudiencePreview }>(
      "/api/admin/messages/preview",
      payload,
    )
  ).data.data;
}
export async function sendMessage(
  payload: MessagePayload & { confirmation: string },
) {
  return (
    await admin.post<{ data: { id: string; recipients: number } }>(
      "/api/admin/messages",
      payload,
    )
  ).data.data;
}
export async function sentMessages() {
  return (
    (await admin.get<{ data: SentMessage[] | null }>("/api/admin/messages"))
      .data.data ?? []
  );
}
export async function inboxMessages() {
  return (
    (await api.get<{ data: InboxMessage[] | null }>("/messages")).data.data ??
    []
  );
}
export async function markRead(id: string) {
  await api.patch(`/messages/${id}/read`);
}
