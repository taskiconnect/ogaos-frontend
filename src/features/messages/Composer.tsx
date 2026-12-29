"use client";
import { useEffect, useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, Copy, Laptop, Smartphone, Trash2 } from "lucide-react";
import { useAdminAuthStore } from "@/stores/adminAuthStore";
import {
  AudiencePreview,
  createTemplate,
  deleteTemplate,
  EmailTemplate,
  emailTemplates,
  findRecipients,
  MessagePayload,
  previewMessage,
  Recipient,
  Sender,
  sendMessage,
  sentMessages,
  TemplateCategory,
  TemplateInput,
  updateTemplate,
} from "./api";
import { Block, DocumentView, formatMessageDate, MessageButton, safeLink } from "./document";
import RichTextEditor from "./RichTextEditor";

const field = "w-full rounded-xl border border-border bg-background p-3";
const button = "rounded-lg border border-border px-3 py-2 text-sm disabled:opacity-40";
const emptyBlock = (): Block => ({ kind: "paragraph", runs: [{ text: "" }] });

export const SENDERS: { value: Sender; address: string; use: string }[] = [
  { value: "support", address: "support@ogaos.com", use: "Account and billing help. Replies reach the support team." },
  { value: "customer", address: "customer@ogaos.com", use: "News, new features and offers for OgaOS customers." },
  { value: "noreply", address: "do-not-reply@ogaos.com", use: "Automatic notices nobody needs to answer." },
];

export const AUDIENCES: { value: string; label: string }[] = [
  { value: "selected", label: "People I choose" },
  { value: "all", label: "Everyone with an active account" },
  { value: "owners", label: "All business owners" },
  { value: "expiring", label: "Owners whose plan ends in the next 7 days" },
  { value: "grace", label: "Owners whose plan has ended (grace days)" },
  { value: "expired", label: "Owners whose plan has expired" },
  { value: "free", label: "Owners on the Free plan" },
  { value: "plan:growth", label: "Owners on Growth" },
  { value: "plan:pro", label: "Owners on Pro" },
  { value: "plan:premium", label: "Owners on Premium" },
];

const CATEGORIES: { value: TemplateCategory; label: string }[] = [
  { value: "subscriptions", label: "Subscriptions" },
  { value: "growth", label: "Growth" },
  { value: "announcements", label: "Announcements" },
  { value: "account", label: "Account" },
];

const validButtonLink = (v: string) => !v || (v.startsWith("/") && !v.startsWith("//")) || safeLink(v);

export default function Composer() {
  const role = useAdminAuthStore((s) => s.user?.role);
  const allowed = role === "super_admin" || role === "support";
  const qc = useQueryClient();

  const [template, setTemplate] = useState<EmailTemplate | null>(null);
  const [sender, setSender] = useState<Sender>("support");
  const [label, setLabel] = useState("");
  const [subject, setSubject] = useState("");
  const [blocks, setBlocks] = useState<Block[]>([emptyBlock()]);
  const [initialBlocks, setInitialBlocks] = useState<Block[] | undefined>(undefined);
  const [buttonLabel, setButtonLabel] = useState("");
  const [buttonUrl, setButtonUrl] = useState("");
  const [audience, setAudience] = useState("selected");
  type Channel = "both" | "in_app" | "email";
  const [channel, setChannel] = useState<Channel>("in_app");
  const [popup, setPopup] = useState(false);
  const inApp = channel !== "email";
  const email = channel !== "in_app";
  const [selected, setSelected] = useState<Recipient[]>([]);
  const [search, setSearch] = useState("");
  const [term, setTerm] = useState("");
  const [preview, setPreview] = useState<AudiencePreview | null>(null);
  const [device, setDevice] = useState<"computer" | "phone">("computer");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [resetSignal, setResetSignal] = useState(0);
  const [copied, setCopied] = useState("");
  const [saveOpen, setSaveOpen] = useState(false);
  const [newName, setNewName] = useState("");
  const [newCategory, setNewCategory] = useState<TemplateCategory>("announcements");

  useEffect(() => {
    // On a phone, preview the email at phone size first.
    if (window.innerWidth < 768) setDevice("phone");
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => setTerm(search), 300);
    return () => clearTimeout(timer);
  }, [search]);

  const users = useQuery({
    queryKey: ["message-recipients", term],
    queryFn: () => findRecipients(term),
    enabled: allowed && audience === "selected",
  });
  const history = useQuery({ queryKey: ["admin-messages"], queryFn: sentMessages, enabled: allowed });
  const library = useQuery({ queryKey: ["email-templates"], queryFn: emailTemplates, enabled: allowed });

  function edit(action: () => void) {
    action();
    setPreview(null);
    setNotice("");
  }

  function applyTemplate(t: EmailTemplate) {
    edit(() => {
      setTemplate(t);
      setSender(t.sender);
      setLabel(t.label);
      setSubject(t.subject);
      setButtonLabel(t.button_label);
      setButtonUrl(t.button_url);
      setAudience(t.audience || "selected");
      setChannel("both"); // templates are written as emails; they also land in the app
      setBlocks(t.document.length ? t.document : [emptyBlock()]);
      setInitialBlocks(t.document);
      setResetSignal((n) => n + 1);
      if (t.audience !== "selected") setSelected([]);
    });
  }

  function startBlank() {
    edit(() => {
      setTemplate(null);
      setSender("support");
      setLabel("");
      setSubject("");
      setButtonLabel("");
      setButtonUrl("");
      setAudience("selected");
      setBlocks([emptyBlock()]);
      setInitialBlocks(undefined);
      setResetSignal((n) => n + 1);
    });
  }

  const design = {
    label: label.trim(),
    subject: subject.trim(),
    document: blocks,
    button_label: buttonLabel.trim(),
    button_url: buttonUrl.trim(),
    sender,
  };
  const payload: MessagePayload = {
    ...design,
    all: audience === "all",
    audience,
    template_id: template?.id ?? null,
    in_app: inApp,
    popup: inApp && popup,
    email,
    user_ids: audience === "selected" ? selected.map((u) => u.id).sort() : [],
  };

  const buttonOk =
    !!design.button_label === !!design.button_url && validButtonLink(design.button_url) && design.button_label.length <= 40;
  const contentValid =
    new TextEncoder().encode(design.subject).length <= 160 &&
    !!design.subject &&
    design.label.length <= 40 &&
    buttonOk &&
    blocks.length <= 100 &&
    blocks.some((b) => b.runs.some((r) => r.text.trim())) &&
    new TextEncoder().encode(blocks.flatMap((b) => b.runs.map((r) => r.text)).join("")).length <= 50000 &&
    blocks.every((b) => b.runs.every((r) => !r.link || safeLink(r.link)));
  const valid = contentValid && (audience !== "selected" || (selected.length > 0 && selected.length <= 1000));

  async function act(send: boolean) {
    if (!valid || busy || (send && !preview)) return;
    setBusy(true);
    setNotice("");
    try {
      if (send && preview) {
        const result = await sendMessage({ ...payload, confirmation: preview.confirmation });
        setNotice(
          `Message sent to ${result.recipients} ${result.recipients === 1 ? "person" : "people"}${
            channel === "email" ? " by email." : channel === "both" ? " in the app and by email." : " in the app."
          }${inApp && popup ? " It will open as a pop-up." : ""}`,
        );
        setSelected([]);
        setPreview(null);
        await qc.invalidateQueries({ queryKey: ["admin-messages"] });
      } else setPreview(await previewMessage(payload));
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Request failed. Please retry.");
      if (!send) setPreview(null);
    } finally {
      setBusy(false);
    }
  }

  async function saveTemplate(asNew: boolean) {
    if (!contentValid || busy) return;
    setBusy(true);
    setNotice("");
    try {
      const input: TemplateInput = {
        ...design,
        name: asNew ? newName.trim() : template!.name,
        category: asNew ? newCategory : template!.category,
        description: asNew ? "" : template!.description,
        audience,
      };
      if (asNew) {
        const { id } = await createTemplate(input);
        setSaveOpen(false);
        setNewName("");
        const fresh = await qc.fetchQuery({ queryKey: ["email-templates"], queryFn: emailTemplates });
        setTemplate(fresh.templates.find((t) => t.id === id) ?? null);
        setNotice(`Saved “${input.name}” to your templates.`);
      } else if (template) {
        await updateTemplate(template.id, input);
        await qc.invalidateQueries({ queryKey: ["email-templates"] });
        setTemplate({ ...template, ...input });
        setNotice(
          template.key?.startsWith("subscription_")
            ? `Saved. Automatic ${template.name.toLowerCase()} emails will use this wording from now on.`
            : "Template saved.",
        );
      }
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Template could not be saved.");
    } finally {
      setBusy(false);
    }
  }

  async function removeTemplate(t: EmailTemplate) {
    if (t.is_builtin || busy) return;
    setBusy(true);
    try {
      await deleteTemplate(t.id);
      if (template?.id === t.id) setTemplate(null);
      await qc.invalidateQueries({ queryKey: ["email-templates"] });
      setNotice(`Deleted “${t.name}”.`);
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Template could not be deleted.");
    } finally {
      setBusy(false);
    }
  }

  async function copyPlaceholder(key: string) {
    try {
      await navigator.clipboard.writeText(key);
      setCopied(key);
      setTimeout(() => setCopied(""), 1500);
    } catch {
      setCopied("");
    }
  }

  const grouped = useMemo(() => {
    const list = library.data?.templates ?? [];
    return CATEGORIES.map((c) => ({ ...c, items: list.filter((t) => t.category === c.value) })).filter(
      (g) => g.items.length,
    );
  }, [library.data]);

  const senderInfo = SENDERS.find((s) => s.value === sender)!;

  if (!allowed) return <p className="p-8">Messaging is available to support and super administrators.</p>;

  return (
    <main className="mx-auto max-w-7xl space-y-6 p-4 sm:p-8">
      <header>
        <p className="text-sm text-blue-400">Customer communication</p>
        <h1 className="text-3xl font-semibold">Messages</h1>
        <p className="mt-2 text-muted-foreground">
          Start from a template or write your own. Names, business names, plans and dates fill in for each person.
        </p>
      </header>

      <div className="grid gap-6 lg:grid-cols-[18rem_minmax(0,1fr)]">
        <aside aria-label="Email templates" className="space-y-4 rounded-2xl border border-border bg-card p-4 lg:sticky lg:top-4 lg:self-start oga-card">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-semibold">Templates</h2>
            <button type="button" className="text-sm text-blue-500 hover:underline" onClick={startBlank}>
              Blank message
            </button>
          </div>
          {library.isLoading && <p role="status" className="text-sm">Loading templates…</p>}
          {library.isError && (
            <p role="alert" className="text-sm">
              Templates unavailable.{" "}
              <button type="button" className="underline" onClick={() => library.refetch()}>
                Retry
              </button>
            </p>
          )}
          <div className="max-h-[28rem] space-y-4 overflow-y-auto lg:max-h-[calc(100vh-12rem)]">
            {grouped.map((g) => (
              <section key={g.value} className="space-y-1">
                <h3 className="px-2 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">{g.label}</h3>
                {g.items.map((t) => {
                  const active = template?.id === t.id;
                  return (
                    <div
                      key={t.id}
                      className={`group flex items-start gap-1 rounded-xl border ${
                        active ? "border-blue-500/50 bg-blue-500/10" : "border-transparent hover:bg-muted/50"
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => applyTemplate(t)}
                        aria-pressed={active}
                        className="min-w-0 flex-1 px-3 py-2 text-left"
                      >
                        <span className="block text-sm font-semibold">{t.name}</span>
                        <span className="block text-xs text-muted-foreground">{t.description || "Your template"}</span>
                      </button>
                      {!t.is_builtin && (
                        <button
                          type="button"
                          aria-label={`Delete ${t.name}`}
                          title="Delete template"
                          onClick={() => removeTemplate(t)}
                          className="m-1 grid size-8 place-items-center rounded-lg text-muted-foreground hover:bg-muted hover:text-red-500"
                        >
                          <Trash2 className="size-4" />
                        </button>
                      )}
                    </div>
                  );
                })}
              </section>
            ))}
          </div>
          {!!library.data?.placeholders.length && (
            <section className="space-y-2 border-t border-border pt-4">
              <h3 className="text-sm font-semibold">Filled in for each person</h3>
              <p className="text-xs text-muted-foreground">Click to copy, then paste into the subject or message.</p>
              <ul className="space-y-1">
                {library.data.placeholders.map((p) => (
                  <li key={p.key}>
                    <button
                      type="button"
                      onClick={() => copyPlaceholder(p.key)}
                      className="flex w-full items-center gap-2 rounded-lg px-2 py-1 text-left hover:bg-muted/50"
                    >
                      <code className="rounded-md bg-blue-500/10 px-1.5 py-0.5 text-xs font-semibold text-blue-500">{p.key}</code>
                      <span className="min-w-0 flex-1 truncate text-xs text-muted-foreground">{p.meaning}</span>
                      {copied === p.key ? <Check className="size-3.5 text-blue-500" /> : <Copy className="size-3.5 text-muted-foreground" />}
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </aside>

        <div className="min-w-0 space-y-6">
          <fieldset disabled={busy} className="space-y-5 rounded-2xl border border-border bg-card p-5 disabled:opacity-70 oga-card">
            {template && (
              <p className="rounded-xl bg-blue-500/10 px-4 py-3 text-sm">
                Using <strong>{template.name}</strong>. Edit anything below before sending; the template itself changes only if you save it.
              </p>
            )}

            <div className="grid gap-4 md:grid-cols-2">
              <label className="block space-y-2">
                <span className="font-medium">From</span>
                <select className={field} value={sender} onChange={(e) => edit(() => setSender(e.target.value as Sender))}>
                  {SENDERS.map((s) => (
                    <option key={s.value} value={s.value}>
                      {s.address}
                    </option>
                  ))}
                </select>
                <span className="block text-xs text-muted-foreground">{senderInfo.use}</span>
              </label>
              <label className="block space-y-2">
                <span className="font-medium">Send to</span>
                <select
                  className={field}
                  value={audience}
                  onChange={(e) => edit(() => setAudience(e.target.value))}
                >
                  {AUDIENCES.map((a) => (
                    <option key={a.value} value={a.value}>
                      {a.label}
                    </option>
                  ))}
                </select>
                <span className="block text-xs text-muted-foreground">
                  Plan groups count each business owner once, by their main business.
                </span>
              </label>
            </div>

            {audience === "selected" && (
              <section className="space-y-3 rounded-xl border border-border p-4">
                <label className="block space-y-2">
                  <span className="font-medium">Find people</span>
                  <input
                    className={field}
                    placeholder="Search name or email"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                  />
                </label>
                <p className="text-sm">{selected.length} selected · search returns up to 50 people</p>
                <div className="flex flex-wrap gap-2">
                  {selected.map((u) => (
                    <button
                      type="button"
                      className={button}
                      key={u.id}
                      onClick={() => edit(() => setSelected((prev) => prev.filter((x) => x.id !== u.id)))}
                      aria-label={`Remove ${u.email}`}
                    >
                      {u.email} ×
                    </button>
                  ))}
                </div>
                {users.isLoading && <p role="status">Loading people…</p>}
                {users.isError && (
                  <p role="alert">
                    Could not load people.{" "}
                    <button type="button" onClick={() => users.refetch()}>
                      Retry
                    </button>
                  </p>
                )}
                <div className="max-h-48 overflow-y-auto rounded-lg border border-border">
                  {users.data?.map((u) => (
                    <label className="flex gap-3 border-b border-border p-3" key={u.id}>
                      <input
                        type="checkbox"
                        checked={selected.some((x) => x.id === u.id)}
                        onChange={(e) =>
                          edit(() =>
                            setSelected((prev) =>
                              e.target.checked ? [...prev, u] : prev.filter((x) => x.id !== u.id),
                            ),
                          )
                        }
                      />
                      <span>
                        {u.first_name} {u.last_name}
                        <span className="block text-xs text-muted-foreground">{u.email}</span>
                      </span>
                    </label>
                  ))}
                  {users.data?.length === 0 && <p className="p-3">No matching people.</p>}
                </div>
              </section>
            )}

            <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
              <label className="block space-y-2">
                <span className="font-medium">Label (optional)</span>
                <input
                  className={field}
                  maxLength={40}
                  placeholder="e.g. Subscription ended"
                  value={label}
                  onChange={(e) => edit(() => setLabel(e.target.value))}
                />
                <span className="block text-xs text-muted-foreground">Small blue line above the headline.</span>
              </label>
              <label className="block space-y-2">
                <span className="font-medium">Subject and headline</span>
                <input
                  className={field}
                  maxLength={160}
                  value={subject}
                  onChange={(e) => edit(() => setSubject(e.target.value))}
                />
              </label>
            </div>

            <section className="space-y-3">
              <h2 className="font-medium">Message</h2>
              <p className="text-sm text-muted-foreground">
                Select text and use the toolbar, or press Ctrl/⌘+B, I, U or K. Pasted text arrives unformatted.
              </p>
              <RichTextEditor
                resetSignal={resetSignal}
                initial={initialBlocks}
                disabled={busy}
                onChange={(next) => edit(() => setBlocks(next.length ? next : [emptyBlock()]))}
              />
              {blocks.length > 100 && (
                <p role="alert" className="text-sm text-red-500">
                  This message has {blocks.length} paragraphs. Keep it to 100 or fewer.
                </p>
              )}
            </section>

            <div className="grid gap-4 md:grid-cols-2">
              <label className="block space-y-2">
                <span className="font-medium">Button text (optional)</span>
                <input
                  className={field}
                  maxLength={40}
                  placeholder="e.g. Renew {{plan}}"
                  value={buttonLabel}
                  onChange={(e) => edit(() => setButtonLabel(e.target.value))}
                />
              </label>
              <label className="block space-y-2">
                <span className="font-medium">Button link</span>
                <input
                  className={field}
                  placeholder="/dashboard/subscription or https://…"
                  value={buttonUrl}
                  onChange={(e) => edit(() => setButtonUrl(e.target.value))}
                  aria-invalid={!buttonOk}
                />
                <span className={`block text-xs ${buttonOk ? "text-muted-foreground" : "text-red-500"}`}>
                  {buttonOk
                    ? "Start with / for an OgaOS page, such as /dashboard/subscription."
                    : "Give the button both text and a link that starts with / or https://."}
                </span>
              </label>
            </div>

            <fieldset className="space-y-3 rounded-xl border border-border p-4">
              <legend className="px-1 font-medium">How should it be delivered?</legend>
              {(
                [
                  ["in_app", "In the app only", "Appears in their Messages and the notification bell."],
                  ["email", "Email only", "Sent to their email address. Nothing appears in the app."],
                  ["both", "In the app and by email", "Both of the above."],
                ] as const
              ).map(([value, text, hint]) => (
                <label key={value} className="flex items-start gap-3">
                  <input
                    type="radio"
                    name="channel"
                    className="mt-1"
                    checked={channel === value}
                    onChange={() => edit(() => setChannel(value))}
                  />
                  <span>
                    {text}
                    <span className="block text-sm text-muted-foreground">{hint}</span>
                  </span>
                </label>
              ))}
              <label className={`flex items-start gap-3 border-t border-border pt-3 ${inApp ? "" : "opacity-40"}`}>
                <input
                  type="checkbox"
                  className="mt-1"
                  disabled={!inApp}
                  checked={inApp && popup}
                  onChange={(e) => edit(() => setPopup(e.target.checked))}
                />
                <span>
                  Show as a pop-up
                  <span className="block text-sm text-muted-foreground">
                    Opens on their screen the next time they use OgaOS, until they close it.
                  </span>
                </span>
              </label>
            </fieldset>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-40"
                disabled={!valid}
                onClick={() => act(false)}
              >
                Preview and check recipients
              </button>
              {template && (
                <button type="button" className={button} disabled={!contentValid} onClick={() => saveTemplate(false)}>
                  Save changes to “{template.name}”
                </button>
              )}
              <button type="button" className={button} disabled={!contentValid} onClick={() => setSaveOpen((v) => !v)}>
                Save as new template
              </button>
            </div>

            {saveOpen && (
              <div className="flex flex-wrap items-end gap-3 rounded-xl border border-border p-4">
                <label className="block min-w-56 flex-1 space-y-1">
                  <span className="text-sm font-medium">Template name</span>
                  <input className={field} maxLength={80} value={newName} onChange={(e) => setNewName(e.target.value)} />
                </label>
                <label className="block space-y-1">
                  <span className="text-sm font-medium">Category</span>
                  <select
                    className={field}
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value as TemplateCategory)}
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c.value} value={c.value}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </label>
                <button
                  type="button"
                  className="rounded-lg bg-blue-600 px-4 py-3 text-sm font-semibold text-white disabled:opacity-40"
                  disabled={!newName.trim() || !contentValid}
                  onClick={() => saveTemplate(true)}
                >
                  Save template
                </button>
              </div>
            )}
          </fieldset>

          {busy && <p role="status">Processing…</p>}
          {notice && (
            <p role="status" className="rounded-xl border border-border p-4">
              {notice}
            </p>
          )}

          {preview ? (
            <section className="space-y-4 rounded-2xl border border-blue-500/60 bg-card p-5 oga-card">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="text-lg font-semibold">Ready to send</h2>
                  <p className="text-sm text-muted-foreground">
                    Reaches <strong className="text-foreground">{preview.count} {preview.count === 1 ? "person" : "people"}</strong>
                    {channel === "email" ? " by email only" : channel === "both" ? " in the app and by email" : " in the app only"}
                    {inApp && popup ? ", shown as a pop-up" : ""}.
                  </p>
                </div>
                <button
                  type="button"
                  className="rounded-lg bg-blue-600 px-5 py-3 font-semibold text-white disabled:opacity-40"
                  disabled={preview.count === 0 || !valid || busy}
                  onClick={() => act(true)}
                >
                  Send message
                </button>
              </div>
              {email && preview.sample && (
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
                    <p className="min-w-0 text-muted-foreground">
                      From <strong className="text-foreground">{preview.sample.from || senderInfo.address}</strong>
                      {preview.sample.email ? (
                        <>
                          {" "}· example for <strong className="text-foreground">{preview.sample.email}</strong>
                        </>
                      ) : null}
                    </p>
                    <div role="group" aria-label="Preview size" className="flex rounded-lg border border-border p-0.5">
                      {(
                        [
                          ["computer", "Computer", Laptop],
                          ["phone", "Phone", Smartphone],
                        ] as const
                      ).map(([value, text, Icon]) => (
                        <button
                          key={value}
                          type="button"
                          aria-pressed={device === value}
                          onClick={() => setDevice(value)}
                          className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 ${
                            device === value ? "bg-blue-600 text-white" : "text-muted-foreground"
                          }`}
                        >
                          <Icon className="size-4" /> {text}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="overflow-x-auto rounded-xl bg-[#EEF2F7] p-3">
                    <iframe
                      title="Email preview"
                      sandbox=""
                      srcDoc={preview.sample.html}
                      className="mx-auto block h-[720px] rounded-lg border-0 bg-white"
                      style={{ width: device === "phone" ? 375 : "100%", minWidth: device === "phone" ? 375 : 640 }}
                    />
                  </div>
                </div>
              )}
              {!email && (
                <div className="rounded-xl bg-background p-5">
                  {design.label && <p className="text-xs font-bold uppercase tracking-wider text-blue-500">{design.label}</p>}
                  <h3 className="mb-3 text-xl font-semibold">{design.subject}</h3>
                  <DocumentView document={blocks} />
                  <div className="mt-4">
                    <MessageButton
                      label={design.button_label}
                      url={design.button_url.startsWith("/") ? `${typeof window !== "undefined" ? window.location.origin : ""}${design.button_url}` : design.button_url}
                    />
                  </div>
                  <p className="mt-4 text-xs text-muted-foreground">Placeholders such as {"{{first_name}}"} are filled in for each reader.</p>
                </div>
              )}
            </section>
          ) : (
            <section className="space-y-3 rounded-2xl border border-dashed border-border p-5 text-sm text-muted-foreground">
              Press <strong className="text-foreground">Preview and check recipients</strong> to see the email exactly as it
              will arrive, on a computer and on a phone, before you send.
            </section>
          )}

          <section className="space-y-3">
            <h2 className="text-xl font-semibold">Sent messages</h2>
            {history.isLoading && <p>Loading history…</p>}
            {history.isError && (
              <p role="alert">
                History unavailable. <button onClick={() => history.refetch()}>Retry</button>
              </p>
            )}
            {history.data?.length === 0 && <p>No messages yet.</p>}
            {history.data?.map((m) => (
              <article key={m.id} className="rounded-xl border border-border p-4">
                <h3 className="font-semibold">{m.subject}</h3>
                <p className="text-sm text-muted-foreground">
                  {formatMessageDate(m.created_at)} · {m.recipients} recipients ·{" "}
                  {m.in_app === false ? "email only" : `${m.read_count} read`}
                  {m.email && m.in_app !== false ? " · also emailed" : ""}
                  {m.popup ? " · pop-up" : ""}
                  {m.email && m.sender ? ` · from ${SENDERS.find((s) => s.value === m.sender)?.address ?? m.sender}` : ""}
                </p>
              </article>
            ))}
          </section>
        </div>
      </div>
    </main>
  );
}
