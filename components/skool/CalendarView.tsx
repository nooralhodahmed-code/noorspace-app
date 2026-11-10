"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Loader2, Pencil, Trash2, X } from "lucide-react";
import { createClient } from "@/utils/supabase/client";
import type { EventRow } from "@/lib/format";
import { MENU_SHADOW } from "./SkoolMenu";

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const MONTHS = Array.from({ length: 12 }, (_, index) =>
  new Date(2024, index, 1).toLocaleDateString("en-US", { month: "long" })
);
const EVENT_TYPES = ["Zoom", "Meet", "Offline"] as const;

function monthLabel(date: Date) {
  return date.toLocaleDateString("en-US", { month: "long", year: "numeric" });
}

function buildMonth(view: Date) {
  const first = new Date(view.getFullYear(), view.getMonth(), 1);
  const startOffset = (first.getDay() + 6) % 7;
  const daysInMonth = new Date(view.getFullYear(), view.getMonth() + 1, 0).getDate();
  const cells: Array<{ date: Date; inMonth: boolean }> = [];

  for (let i = 0; i < startOffset; i++) {
    const date = new Date(view.getFullYear(), view.getMonth(), -startOffset + i + 1);
    cells.push({ date, inMonth: false });
  }
  for (let day = 1; day <= daysInMonth; day++) {
    cells.push({ date: new Date(view.getFullYear(), view.getMonth(), day), inMonth: true });
  }
  while (cells.length % 7 !== 0) {
    const last = cells[cells.length - 1].date;
    cells.push({ date: new Date(last.getFullYear(), last.getMonth(), last.getDate() + 1), inMonth: false });
  }
  return cells;
}

function toLocalInput(iso: string) {
  const date = new Date(iso);
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

type EditorState = null | { event?: EventRow };

export default function CalendarView({
  events,
  communityId,
  isOwner = false,
}: {
  events: EventRow[];
  communityId: string;
  isOwner?: boolean;
}) {
  const router = useRouter();
  const [view, setView] = useState(() => new Date());
  const [selected, setSelected] = useState<EventRow | null>(null);
  const [userId, setUserId] = useState<string | null>(null);
  const [rsvpState, setRsvpState] = useState<{ eventId: string; going: boolean } | null>(null);
  const [rsvpLoading, setRsvpLoading] = useState(false);

  const [editor, setEditor] = useState<EditorState>(null);
  const [monthMenu, setMonthMenu] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [startsAt, setStartsAt] = useState("");
  const [endsAt, setEndsAt] = useState("");
  const [joinUrl, setJoinUrl] = useState("");
  const [eventType, setEventType] = useState<(typeof EVENT_TYPES)[number]>("Zoom");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const cells = useMemo(() => buildMonth(view), [view]);
  const today = new Date();
  const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const nowLabel = new Date().toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
  /* Skool prints the clock like `11:41pm Cairo time`. */
  const clockLabel = nowLabel.replace(/\s?(AM|PM)/i, (match) => match.trim().toLowerCase());
  const cityLabel = (timezone.split("/").pop() ?? timezone).replace(/_/g, " ");

  useEffect(() => {
    const supabase = createClient();
    void (async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      setUserId(user?.id ?? null);
    })();
  }, []);

  useEffect(() => {
    if (!selected || !userId) return;
    const eventId = selected.id;
    const supabase = createClient();
    void (async () => {
      const { data } = await supabase
        .from("event_rsvps")
        .select("id")
        .eq("event_id", eventId)
        .eq("member_id", userId)
        .limit(1);
      setRsvpState({ eventId, going: Boolean(data && data.length > 0) });
    })();
  }, [selected, userId]);

  // Keyed to the open event, so switching events reads as "not going" until the fetch lands.
  const rsvped = Boolean(selected && rsvpState?.eventId === selected.id && rsvpState.going);

  const toggleRsvp = async () => {
    if (!selected) return;
    if (!userId) {
      router.push("/login");
      return;
    }
    setRsvpLoading(true);
    const supabase = createClient();
    const next = !rsvped;

    const { error: rsvpError } = next
      ? await supabase.from("event_rsvps").insert({ event_id: selected.id, member_id: userId })
      : await supabase.from("event_rsvps").delete().eq("event_id", selected.id).eq("member_id", userId);

    setRsvpLoading(false);
    if (!rsvpError || rsvpError.code === "23505") setRsvpState({ eventId: selected.id, going: next });
  };

  /* Skool's calendar has no "Create event" button: you either answer the first-event card or click a
     day number (each day number is a button on skool.com). */
  const startWith = (preset: string, day?: Date) => {
    setEditor({});
    setTitle(preset);
    setDescription("");
    const start = day
      ? new Date(day.getFullYear(), day.getMonth(), day.getDate(), 10, 0, 0, 0)
      : (() => {
          const now = new Date();
          now.setMinutes(0, 0, 0);
          now.setHours(now.getHours() + 1);
          return now;
        })();
    const end = new Date(start.getTime() + 60 * 60 * 1000);
    setStartsAt(toLocalInput(start.toISOString()));
    setEndsAt(toLocalInput(end.toISOString()));
    setJoinUrl("");
    setEventType("Zoom");
    setError("");
  };

  const openEdit = (event: EventRow) => {
    setEditor({ event });
    setTitle(event.title);
    setDescription(event.description ?? "");
    setStartsAt(toLocalInput(event.starts_at));
    setEndsAt(event.ends_at ? toLocalInput(event.ends_at) : "");
    setJoinUrl(event.join_url ?? "");
    setEventType(
      EVENT_TYPES.includes((event.type ?? "") as (typeof EVENT_TYPES)[number])
        ? ((event.type ?? "Zoom") as (typeof EVENT_TYPES)[number])
        : "Zoom"
    );
    setError("");
  };

  const saveEvent = async () => {
    if (!title.trim() || !startsAt) return;
    setSaving(true);
    setError("");

    const supabase = createClient();
    const payload = {
      community_id: communityId,
      creator_id: userId,
      title: title.trim(),
      description: description.trim() || null,
      starts_at: new Date(startsAt).toISOString(),
      ends_at: endsAt ? new Date(endsAt).toISOString() : null,
      join_url: joinUrl.trim() || null,
      type: eventType,
    };

    const { error: saveError } = editor?.event
      ? await supabase.from("events").update(payload).eq("id", editor.event.id)
      : await supabase.from("events").insert(payload);

    setSaving(false);

    if (saveError) {
      setError(saveError.message);
      return;
    }

    setEditor(null);
    setSelected(null);
    router.refresh();
  };

  const deleteEvent = async (event: EventRow) => {
    if (!window.confirm(`Delete â€œ${event.title}â€?`)) return;
    const supabase = createClient();
    await supabase.from("events").update({ is_deleted: true }).eq("id", event.id);
    setEditor(null);
    setSelected(null);
    router.refresh();
  };

  const eventsFor = (date: Date) =>
    events.filter((event) => {
      const start = new Date(event.starts_at);
      return (
        start.getFullYear() === date.getFullYear() &&
        start.getMonth() === date.getMonth() &&
        start.getDate() === date.getDate()
      );
    });

  return (
    <main className="mx-auto w-full max-w-[1109px] px-3 pb-24 pt-8">
      <div className="flex h-12 items-center">
        <button
          type="button"
          onClick={() => setView(new Date())}
          className="flex h-10 items-center rounded-[25px] border-[0.8px] border-line bg-surface px-[14px] text-[14px] text-mut hover:text-fg"
        >
          Today
        </button>

        <div className="mx-auto flex flex-col items-center px-4">
          <button
            type="button"
            onClick={() => setMonthMenu(!monthMenu)}
            className="text-[16px] font-bold leading-6 text-fg"
          >
            {monthLabel(view)}
          </button>
          <Link href="/settings?t=Account" className="text-[13px] leading-5 text-mut hover:text-fg">
            {clockLabel} {cityLabel} time
          </Link>
        </div>

        <span aria-hidden="true" className="w-[67px]" />
      </div>

      {monthMenu && (
        <>
          <div className="fixed inset-0 z-20" onClick={() => setMonthMenu(false)} />
          <div
            className="sk-menu-in absolute left-1/2 top-[132px] z-30 flex w-[186px] -translate-x-1/2 flex-col rounded-[10px] bg-surface py-3"
            style={{ boxShadow: MENU_SHADOW, transformOrigin: "top center" }}
          >
            {MONTHS.map((name, index) => (
              <button
                key={name}
                type="button"
                onClick={() => {
                  setView(new Date(view.getFullYear(), index, 1));
                  setMonthMenu(false);
                }}
                className={`flex h-11 shrink-0 items-center px-[15px] text-left text-[15px] font-bold transition-colors hover:bg-raise ${
                  index === view.getMonth() ? "text-fg" : "text-mut"
                }`}
              >
                {name}
              </button>
            ))}
          </div>
        </>
      )}

      <div className="mt-10 border-[0.8px] border-line">
        <div className="flex">
          {WEEKDAYS.map((day) => (
            <div
              key={day}
              className="flex h-[37px] flex-1 items-center justify-center border-r-[0.8px] border-line text-[13px] font-bold uppercase text-fg last:border-r-0"
            >
              {day}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-7">
          {cells.map(({ date, inMonth }, index) => {
            const dayEvents = eventsFor(date);
            const isToday =
              date.getDate() === today.getDate() &&
              date.getMonth() === today.getMonth() &&
              date.getFullYear() === today.getFullYear();

            return (
              <div
                key={`${date.toISOString()}-${index}`}
                className={`flex h-[122px] flex-col items-center overflow-hidden border-t-[0.8px] border-r-[0.8px] border-line pt-[6px] [&:nth-child(7n)]:border-r-0 ${
                  inMonth ? "" : "opacity-40"
                }`}
              >
                <span
                  className={`flex h-6 w-6 items-center justify-center rounded-[33px] text-[13px] ${
                    isToday ? "bg-[#e74c3c] text-white" : "text-fg"
                  }`}
                >
                  {isOwner ? (
                    <button
                      type="button"
                      onClick={() => startWith("", date)}
                      aria-label={`Create an event on ${date.toDateString()}`}
                      className="flex h-6 w-6 items-center justify-center rounded-[33px] hover:bg-raise"
                    >
                      {date.getDate()}
                    </button>
                  ) : (
                    date.getDate()
                  )}
                </span>

                <div className="mt-1 w-full space-y-1 px-1">
                  {dayEvents.map((event) => (
                    <button
                      key={event.id}
                      type="button"
                      onClick={() => setSelected(event)}
                      className="block w-full truncate rounded px-1 py-0.5 text-left text-[12px] text-mut hover:bg-raise"
                    >
                      {new Date(event.starts_at).toLocaleTimeString("en-US", {
                        hour: "numeric",
                        minute: "2-digit",
                      })}{" "}
                      - {event.title}
                    </button>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {isOwner && events.length === 0 && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/60" />
          <div
            className="relative w-full max-w-[454px] rounded-[10px] border-[0.8px] border-line bg-surface p-8"
            style={{ boxShadow: MENU_SHADOW }}
          >
            <h1 className="text-[23px] font-bold leading-[34.5px] text-fg">Create your first event</h1>
            <p className="mt-4 text-[16px] leading-6 text-fg">
              One of the fastest ways to build community is to get members together to hangout on a Skool call, Zoom,
              Google Meet, or in-person.
            </p>
            <h4 className="mt-4 text-[16px] font-bold leading-6 text-fg">Try one of these fun formats:</h4>
            <div className="mt-2">
              {["☕ Coffee hour", "💬 Q&A", "💻 Co-working session", "🍺 Happy hour"].map((format) => (
                <button
                  key={format}
                  type="button"
                  onClick={() => startWith(format.replace(/^\S+\s/, ""))}
                  className="block text-left text-[16px] leading-6 text-[#2e6ef5] hover:underline"
                >
                  {format}
                </button>
              ))}
            </div>
            <div className="mt-1 text-[16px] leading-6 text-fg">
              Or,{" "}
              <button type="button" onClick={() => startWith("")} className="text-[#2e6ef5] hover:underline">
                create my own event
              </button>
            </div>
          </div>
        </div>
      )}

      {selected && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/70" onClick={() => setSelected(null)} />
          <div className="relative w-full max-w-[480px] rounded-xl border border-white/10 bg-surface-2 p-6">
            <button
              type="button"
              onClick={() => setSelected(null)}
              aria-label="Close"
              className="absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-full text-white/50 hover:bg-white/10"
            >
              <X size={17} />
            </button>
            <p className="text-[12px] text-dim">
              {new Date(selected.starts_at).toLocaleString("en-US", {
                weekday: "long",
                month: "long",
                day: "numeric",
                hour: "numeric",
                minute: "2-digit",
              })}
            </p>
            <h2 className="mt-2 pr-8 text-[22px] font-bold text-white">{selected.title}</h2>
            {selected.description && <p className="mt-2 text-[14px] leading-6 text-mut">{selected.description}</p>}
            {selected.join_url && (
              <a
                href={selected.join_url}
                target="_blank"
                rel="noreferrer"
                className="mt-2 inline-block text-[13px] text-link hover:underline"
              >
                Join link
              </a>
            )}
            <p className="mt-3 text-[14px] text-mut">ðŸ”’ This event is for members only.</p>

            <button
              type="button"
              onClick={toggleRsvp}
              disabled={rsvpLoading}
              className={`sk-btn mt-6 w-full ${rsvped ? "" : "sk-btn-accent"}`}
            >
              {rsvpLoading ? "Saving..." : rsvped ? "âœ“ Going (click to cancel)" : "RSVP"}
            </button>

            {isOwner && (
              <div className="mt-3 flex gap-2">
                <button
                  type="button"
                  onClick={() => openEdit(selected)}
                  className="sk-btn h-9 flex-1 text-[12px]"
                >
                  <Pencil size={13} />
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => void deleteEvent(selected)}
                  className="sk-btn h-9 flex-1 border-danger/40 text-[12px] text-danger"
                >
                  <Trash2 size={13} />
                  Delete
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {editor && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/60" onClick={() => setEditor(null)} />
          <div className="relative w-full max-w-[520px] rounded-xl border border-white/10 bg-surface p-5">
            <div className="flex items-center justify-between">
              <h2 className="text-[18px] font-medium text-fg">{editor.event ? "Edit event" : "Create event"}</h2>
              <button type="button" onClick={() => setEditor(null)} aria-label="Close" className="text-dim hover:text-fg">
                <X size={18} />
              </button>
            </div>

            <div className="mt-4 space-y-3">
              <label className="block">
                <span className="mb-1.5 block text-[13px] font-medium text-mut">Title</span>
                <input value={title} onChange={(event) => setTitle(event.target.value)} className="sk-input h-11 text-sm" />
              </label>

              <label className="block">
                <span className="mb-1.5 block text-[13px] font-medium text-mut">Description</span>
                <textarea
                  value={description}
                  onChange={(event) => setDescription(event.target.value)}
                  rows={2}
                  className="w-full resize-none rounded-lg border border-white/10 bg-ink p-3 text-sm text-fg outline-none focus:border-white/25"
                />
              </label>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label className="block">
                  <span className="mb-1.5 block text-[13px] font-medium text-mut">Starts</span>
                  <input
                    type="datetime-local"
                    value={startsAt}
                    onChange={(event) => setStartsAt(event.target.value)}
                    className="sk-input h-11 text-sm"
                  />
                </label>
                <label className="block">
                  <span className="mb-1.5 block text-[13px] font-medium text-mut">Ends</span>
                  <input
                    type="datetime-local"
                    value={endsAt}
                    onChange={(event) => setEndsAt(event.target.value)}
                    className="sk-input h-11 text-sm"
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label className="block">
                  <span className="mb-1.5 block text-[13px] font-medium text-mut">Type</span>
                  <select
                    value={eventType}
                    onChange={(event) => setEventType(event.target.value as (typeof EVENT_TYPES)[number])}
                    className="sk-input h-11 text-sm"
                  >
                    {EVENT_TYPES.map((type) => (
                      <option key={type} value={type}>
                        {type}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block">
                  <span className="mb-1.5 block text-[13px] font-medium text-mut">Join link</span>
                  <input
                    value={joinUrl}
                    onChange={(event) => setJoinUrl(event.target.value)}
                    placeholder="https://â€¦"
                    className="sk-input h-11 text-sm"
                  />
                </label>
              </div>
            </div>

            {error && <p className="mt-3 text-[12px] text-danger">{error}</p>}

            <div className="mt-5 flex justify-end gap-2">
              <button type="button" onClick={() => setEditor(null)} className="sk-btn h-10 px-4 text-[13px]">
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void saveEvent()}
                disabled={saving || !title.trim() || !startsAt}
                className="sk-btn sk-btn-accent h-10 px-4 text-[13px]"
              >
                {saving && <Loader2 size={14} className="animate-spin" />}
                {editor.event ? "Save event" : "Create event"}
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}

