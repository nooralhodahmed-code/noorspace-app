"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Check,
  CheckCheck,
  ChevronDown,
  Expand,
  Mic,
  MoreHorizontal,
  Paperclip,
  Search,
  Send,
  Smile,
  Trash2,
  X,
} from "lucide-react";
import { createClient } from "@/utils/supabase/client";
import { friendlyDbError } from "@/lib/errors";
import { displayName, initialsFrom, relativeTime, type PublicProfile } from "@/lib/format";

type ChatMember = PublicProfile & { member_id: string };
type Conversation = {
  id: string;
  last_message_preview: string | null;
  last_message_at: string | null;
  other: PublicProfile | null;
  unread?: boolean;
};
type Message = {
  id: string;
  sender_id: string;
  content: string;
  image_url?: string | null;
  audio_url?: string | null;
  delivered_at?: string | null;
  read_at?: string | null;
  created_at: string;
};

const MESSAGE_COLUMNS = "id, sender_id, content, image_url, audio_url, delivered_at, read_at, created_at";

function recordingLength(seconds: number) {
  const minutes = Math.floor(seconds / 60);
  return `${minutes}:${String(seconds % 60).padStart(2, "0")}`;
}

const PANEL_OFFSET = "max(12px, calc((100vw - 1085px) / 2))";

function clock(iso: string) {
  return new Date(iso).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
}

function dayLabel(iso: string) {
  return new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

function Avatar({
  profile,
  size = 40,
  name,
}: {
  profile?: PublicProfile | null;
  size?: number;
  name?: string;
}) {
  return (
    <span
      className="flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-surface-3 text-[12px] font-medium text-white"
      style={{ width: size, height: size }}
    >
      {profile?.avatar_url ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={profile.avatar_url} alt="" className="h-full w-full object-cover" />
      ) : (
        initialsFrom(name ?? displayName(profile))
      )}
    </span>
  );
}

export default function ChatPopup({
  onClose,
  withMemberId = null,
  communityId = null,
}: {
  onClose: () => void;
  withMemberId?: string | null;
  communityId?: string | null;
}) {
  const supabase = useMemo(() => createClient(), []);
  const [viewerId, setViewerId] = useState<string | null>(null);
  const [viewerProfile, setViewerProfile] = useState<PublicProfile | null>(null);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [members, setMembers] = useState<ChatMember[]>([]);
  const [active, setActive] = useState<Conversation | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [text, setText] = useState("");
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState("");
  const [recording, setRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const bottomRef = useRef<HTMLDivElement>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const cancelledRef = useRef(false);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    const load = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        setLoading(false);
        return;
      }
      setViewerId(user.id);

      const { data: mine } = await supabase
        .from("public_profiles")
        .select("*")
        .eq("id", user.id)
        .maybeSingle();
      setViewerProfile((mine ?? null) as PublicProfile | null);

      const { data: myMemberships } = await supabase
        .from("memberships")
        .select("community_id")
        .eq("member_id", user.id)
        .eq("status", "active");
      const communityIds = ((myMemberships ?? []) as Array<{ community_id: string }>).map(
        (row) => row.community_id
      );

      if (communityIds.length > 0) {
        const { data: memberRows } = await supabase
          .from("public_memberships")
          .select("member_id")
          .in("community_id", communityIds);

        const ids = Array.from(
          new Set(((memberRows ?? []) as Array<{ member_id: string }>).map((row) => row.member_id))
        ).filter((id) => id !== user.id);

        if (ids.length > 0) {
          const { data: profiles } = await supabase.from("public_profiles").select("*").in("id", ids);
          setMembers(
            ((profiles ?? []) as unknown as ChatMember[]).map((profile) => ({
              ...profile,
              member_id: profile.id,
            }))
          );
        }
      }

      const { data: parts } = await supabase
        .from("conversation_participants")
        .select("conversation_id, last_read_at")
        .eq("user_id", user.id);

      const partRows = (parts ?? []) as Array<{ conversation_id: string; last_read_at: string | null }>;
      const conversationIds = partRows.map((row) => row.conversation_id);
      const lastReadByConversation = new Map(partRows.map((row) => [row.conversation_id, row.last_read_at]));

      if (conversationIds.length > 0) {
        const { data: convs } = await supabase
          .from("conversations")
          .select("id, last_message_preview, last_message_at")
          .in("id", conversationIds)
          .order("last_message_at", { ascending: false, nullsFirst: false });

        const rows = (convs ?? []) as Array<{
          id: string;
          last_message_preview: string | null;
          last_message_at: string | null;
        }>;

        const withOthers = await Promise.all(
          rows.map(async (conversation) => {
            const { data: otherParts } = await supabase
              .from("conversation_participants")
              .select("user_id")
              .eq("conversation_id", conversation.id)
              .neq("user_id", user.id);

            const otherId = ((otherParts ?? []) as Array<{ user_id: string }>)[0]?.user_id;
            let other: PublicProfile | null = null;
            if (otherId) {
              const { data: profile } = await supabase
                .from("public_profiles")
                .select("*")
                .eq("id", otherId)
                .maybeSingle();
              other = (profile ?? null) as PublicProfile | null;
            }
            const lastRead = lastReadByConversation.get(conversation.id) ?? null;
            const unread = Boolean(
              conversation.last_message_at && (!lastRead || new Date(conversation.last_message_at) > new Date(lastRead))
            );
            return { ...conversation, other, unread };
          })
        );

        setConversations(withOthers);
      }

      setLoading(false);
    };

    void load();
  }, [supabase]);

  useEffect(() => {
    if (messages.length > 0) bottomRef.current?.scrollIntoView({ block: "end" });
  }, [messages, active]);

  // WhatsApp-style receipts: a message is "delivered" once the recipient's
  // client has received it, and "read" once they open the conversation.
  const markConversationRead = useCallback(
    async (conversationId: string) => {
      if (!viewerId) return;
      const now = new Date().toISOString();
      await supabase
        .from("messages")
        .update({ delivered_at: now })
        .eq("conversation_id", conversationId)
        .neq("sender_id", viewerId)
        .is("delivered_at", null);
      await supabase
        .from("messages")
        .update({ read_at: now, is_read: true })
        .eq("conversation_id", conversationId)
        .neq("sender_id", viewerId)
        .is("read_at", null);
    },
    [supabase, viewerId]
  );

  useEffect(() => {
    if (!active?.id) return;
    const onVisible = () => {
      if (document.visibilityState === "visible") void markConversationRead(active.id);
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, [active?.id, markConversationRead]);

  useEffect(() => {
    if (!viewerId) return;

    const channel = supabase
      .channel("chat-live")
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "messages" }, (payload) => {
        const message = payload.new as Message & { conversation_id?: string };
        if (!message.conversation_id) return;

        if (active?.id === message.conversation_id) {
          setMessages((current) => (current.some((row) => row.id === message.id) ? current : [...current, message]));
          // Only stamp "read" while the window is actually in front of the member;
          // otherwise the message stays at "delivered" until they come back.
          if (message.sender_id !== viewerId && document.visibilityState === "visible") {
            void markConversationRead(message.conversation_id);
          }
        }

        setConversations((current) =>
          current.map((row) =>
            row.id === message.conversation_id
              ? {
                  ...row,
                  last_message_preview: message.content.slice(0, 120),
                  last_message_at: message.created_at,
                  unread: active?.id === row.id ? false : true,
                }
              : row
          )
        );
      })
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "messages" }, (payload) => {
        const message = payload.new as Message;
        setMessages((current) =>
          current.map((row) =>
            row.id === message.id
              ? { ...row, delivered_at: message.delivered_at, read_at: message.read_at }
              : row
          )
        );
      })
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [active?.id, markConversationRead, supabase, viewerId]);

  const loadMessages = async (conversationId: string) => {
    const { data } = await supabase
      .from("messages")
      .select(MESSAGE_COLUMNS)
      .eq("conversation_id", conversationId)
      .eq("is_deleted", false)
      .order("created_at", { ascending: true });
    setMessages((data ?? []) as Message[]);
  };

  const sendVoice = async (blob: Blob) => {
    if (!active || !viewerId) return;
    setSending(true);
    const extension = blob.type.includes("mp4") ? "m4a" : blob.type.includes("ogg") ? "ogg" : "webm";
    const path = `chat/${active.id}/${viewerId}-${Date.now()}.${extension}`;
    const { error: uploadError } = await supabase.storage.from("post-files").upload(path, blob, {
      upsert: false,
      contentType: blob.type || "audio/webm",
    });
    if (uploadError) {
      setSending(false);
      setSendError(friendlyDbError(uploadError.message));
      return;
    }
    const { data: url } = supabase.storage.from("post-files").getPublicUrl(path);
    const { data, error } = await supabase
      .from("messages")
      .insert({
        conversation_id: active.id,
        sender_id: viewerId,
        content: "Voice message",
        audio_url: url.publicUrl,
        type: "audio",
      })
      .select(MESSAGE_COLUMNS)
      .single();
    setSending(false);
    if (error || !data) {
      setSendError(friendlyDbError(error?.message));
      return;
    }
    setMessages((current) => [...current, data as Message]);
  };

  const stopRecording = (cancel = false) => {
    cancelledRef.current = cancel;
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    recorderRef.current?.stop();
  };

  const startRecording = async () => {
    if (!active || !viewerId || sending || recording) return;
    setSendError("");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mimeType = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4"].find((type) =>
        MediaRecorder.isTypeSupported(type)
      );
      const recorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
      chunksRef.current = [];
      cancelledRef.current = false;
      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) chunksRef.current.push(event.data);
      };
      recorder.onstop = () => {
        stream.getTracks().forEach((track) => track.stop());
        const blob = new Blob(chunksRef.current, { type: recorder.mimeType || "audio/webm" });
        setRecording(false);
        setRecordSeconds(0);
        recorderRef.current = null;
        if (!cancelledRef.current && blob.size > 0) void sendVoice(blob);
      };
      recorder.start();
      recorderRef.current = recorder;
      setRecording(true);
      setRecordSeconds(0);
      timerRef.current = window.setInterval(() => setRecordSeconds((seconds) => seconds + 1), 1000);
    } catch {
      setSendError("Microphone access is blocked. Allow the microphone to record a voice message.");
    }
  };

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearInterval(timerRef.current);
      recorderRef.current?.stop();
    };
  }, []);

  const sendImage = async (file: File) => {
    if (!active || !viewerId) return;
    setSending(true);
    const extension = file.name.split(".").pop() ?? "png";
    const path = `chat/${active.id}/${viewerId}-${Date.now()}.${extension}`;
    const { error: uploadError } = await supabase.storage.from("post-images").upload(path, file, { upsert: false });
    if (uploadError) {
      setSending(false);
      return;
    }
    const { data: url } = supabase.storage.from("post-images").getPublicUrl(path);
    const { data, error } = await supabase
      .from("messages")
      .insert({ conversation_id: active.id, sender_id: viewerId, content: "", image_url: url.publicUrl, type: "image" })
      .select(MESSAGE_COLUMNS)
      .single();
    setSending(false);
    if (error || !data) return;
    setMessages((current) => [...current, data as Message]);
  };

  const openConversation = async (conversation: Conversation) => {
    setActive({ ...conversation, unread: false });
    setConversations((current) =>
      current.map((row) => (row.id === conversation.id ? { ...row, unread: false } : row))
    );
    if (viewerId) {
      await supabase
        .from("conversation_participants")
        .update({ last_read_at: new Date().toISOString() })
        .eq("conversation_id", conversation.id)
        .eq("user_id", viewerId);
    }
    await loadMessages(conversation.id);
    await markConversationRead(conversation.id);
  };

  const startChat = async (member: ChatMember) => {
    if (!viewerId) return;

    const { data: conversationId, error } = await supabase.rpc("start_conversation", {
      p_other: member.member_id,
      p_community: communityId,
    });

    if (error || !conversationId) {
      setSendError(
        error?.message?.includes("does not accept messages")
          ? `${displayName(member)} is not accepting messages right now.`
          : error?.message?.includes("turned off")
            ? "Member-to-member chat is turned off in this community."
            : error?.message ?? "Could not start this chat."
      );
      return;
    }

    const next: Conversation = {
      id: conversationId as string,
      last_message_preview: null,
      last_message_at: null,
      other: member,
    };
    setConversations((current) => [next, ...current]);
    setActive(next);
    setMessages([]);
  };

  // Opened from a "Chat" button: jump straight into that member's conversation.
  // This intentionally runs once the member list has loaded.
  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    if (!withMemberId || !viewerId) return;
    const existing = conversations.find((conversation) => conversation.other?.id === withMemberId);
    if (existing) {
      if (active?.id !== existing.id) {
        setActive(existing);
        void loadMessages(existing.id);
      }
      return;
    }
    const member = members.find((row) => row.member_id === withMemberId);
    if (member) void startChat(member);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [withMemberId, viewerId, conversations.length, members.length]);
  /* eslint-enable react-hooks/set-state-in-effect */

  const send = async () => {
    if (!active || !viewerId || !text.trim()) return;
    setSending(true);
    setSendError("");
    const content = text.trim();
    const { data, error } = await supabase
      .from("messages")
      .insert({ conversation_id: active.id, sender_id: viewerId, content, type: "text" })
      .select(MESSAGE_COLUMNS)
      .single();

    setSending(false);
    if (error || !data) {
      setSendError(
        error && /row-level security|permission denied/i.test(error.message)
          ? `${displayName(active.other)} is not accepting messages right now.`
          : friendlyDbError(error?.message)
      );
      return;
    }

    setMessages((current) => [...current, data as Message]);
    setText("");
  };

  const needle = query.trim().toLowerCase();
  const filteredMembers = members.filter((member) => displayName(member).toLowerCase().includes(needle));
  const filteredConversations = conversations.filter((conversation) =>
    displayName(conversation.other).toLowerCase().includes(needle)
  );
  const showMemberList = conversations.length === 0 || needle.length > 0;

  if (active) {
    const otherName = displayName(active.other);
    return (
      <div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/50 p-4">
        <div className="flex max-h-[86vh] w-[630px] max-w-full flex-col overflow-hidden rounded-[8px] bg-surface shadow-[0_24px_70px_rgba(0,0,0,0.6)]">
          <div className="flex shrink-0 items-start gap-3 px-4 pb-3 pt-4">
            <Avatar profile={active.other} size={40} />
            <div className="min-w-0">
              <p className="flex items-baseline gap-2 text-[17px] font-medium leading-6 text-fg">
                {otherName}
                <span className="text-[14px] font-normal text-dim">@{active.other?.username ?? "member"}</span>
              </p>
              <p className="text-[13px] leading-5 text-dim">
                {active.last_message_at
                  ? /now$/.test(relativeTime(active.last_message_at))
                    ? "active now"
                    : `active ${relativeTime(active.last_message_at)} ago`
                  : "new conversation"}
              </p>
            </div>

            <div className="ml-auto flex items-center gap-1 text-mut">
              <button type="button" aria-label="Expand" className="flex h-9 w-9 items-center justify-center rounded-full hover:bg-white/[0.06] hover:text-fg">
                <Expand size={18} />
              </button>
              <button type="button" aria-label="Chat actions" className="flex h-9 w-9 items-center justify-center rounded-full hover:bg-white/[0.06] hover:text-fg">
                <MoreHorizontal size={18} />
              </button>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close chat"
                className="flex h-9 w-9 items-center justify-center rounded-full hover:bg-white/[0.06] hover:text-fg"
              >
                <X size={20} />
              </button>
            </div>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-3">
            {messages.length === 0 ? (
              <p className="pt-16 text-center text-[14px] text-dim">No messages yet. Say hello.</p>
            ) : (
              <>
                <p className="py-4 text-center text-[13px] text-dim">{dayLabel(messages[0].created_at)}</p>
                {messages.map((message) => {
                  const mine = message.sender_id === viewerId;
                  const author = mine ? viewerProfile : active.other;
                  const authorName = mine ? displayName(viewerProfile) : otherName;
                  return (
                    <div key={message.id} className="mt-3 flex gap-3 rounded-[8px] px-1 py-1">
                      <Avatar profile={author} size={32} name={authorName} />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-baseline gap-2">
                          <span className="text-[15px] font-medium text-fg">{authorName}</span>
                          <span className="ml-auto flex items-center gap-1 text-[12px] text-dim">
                            {clock(message.created_at)}
                            {mine &&
                              (message.read_at ? (
                                <CheckCheck size={15} className="text-[#53bdeb]" aria-label="Read" />
                              ) : message.delivered_at ? (
                                <CheckCheck size={15} className="text-mut" aria-label="Delivered" />
                              ) : (
                                <Check size={15} className="text-mut" aria-label="Sent" />
                              ))}
                          </span>
                        </div>
                        {message.audio_url ? (
                          <audio
                            controls
                            preload="metadata"
                            src={message.audio_url}
                            className="mt-1 h-9 w-[260px] max-w-full"
                          />
                        ) : message.image_url ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={message.image_url}
                            alt=""
                            loading="lazy"
                            className="mt-1 max-h-[280px] rounded-lg object-cover"
                          />
                        ) : (
                          <p className="mt-0.5 whitespace-pre-wrap text-[15px] leading-6 text-fg">{message.content}</p>
                        )}
                      </div>
                    </div>
                  );
                })}
                <div ref={bottomRef} />
              </>
            )}
          </div>

          {sendError && (
            <p className="shrink-0 border-t border-white/[0.06] bg-[#333333] px-4 pt-2 text-[12px] text-danger">
              {sendError}
            </p>
          )}

          <div className="flex h-[70px] shrink-0 items-center gap-3 bg-[#333333] px-4">
            {recording ? (
              <>
                <button
                  type="button"
                  onClick={() => stopRecording(true)}
                  aria-label="Cancel voice message"
                  className="text-mut hover:text-danger"
                >
                  <Trash2 size={18} />
                </button>
                <span className="flex items-center gap-2 text-[15px] text-fg">
                  <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-danger" />
                  {recordingLength(recordSeconds)}
                </span>
                <span className="min-w-0 flex-1" />
                <button
                  type="button"
                  onClick={() => stopRecording(false)}
                  aria-label="Send voice message"
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-[#1b9e55] text-white hover:opacity-90"
                >
                  <Send size={18} />
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => void startRecording()}
                  disabled={sending}
                  aria-label="Record voice message"
                  className="shrink-0 text-mut hover:text-fg disabled:opacity-40"
                >
                  <Mic size={20} />
                </button>
                <input
                  value={text}
                  onChange={(event) => setText(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" && !event.shiftKey) {
                      event.preventDefault();
                      void send();
                    }
                  }}
                  placeholder={`Message ${otherName}`}
                  className="h-10 min-w-0 flex-1 bg-transparent text-[16px] text-fg outline-none placeholder:text-mut"
                />
                <div className="flex items-center gap-3 text-mut">
                  <label className="cursor-pointer hover:text-fg" aria-label="Attach image">
                    <Paperclip size={18} />
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      disabled={sending}
                      onChange={(event) => {
                        const file = event.target.files?.[0];
                        if (file) void sendImage(file);
                        event.target.value = "";
                      }}
                    />
                  </label>
                  <button type="button" aria-label="Add emoji" className="hover:text-fg">
                    <Smile size={18} />
                  </button>
                  <button
                    type="button"
                    aria-label="Send"
                    onClick={() => void send()}
                    disabled={sending || !text.trim()}
                    className="text-[13px] font-semibold hover:text-fg disabled:opacity-40"
                  >
                    GIF
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className="fixed top-16 z-[80] flex max-h-[calc(100vh-88px)] w-[500px] max-w-[calc(100vw-24px)] flex-col overflow-hidden rounded-[8px] bg-surface shadow-[0_18px_50px_rgba(0,0,0,0.55)]"
      style={{ right: PANEL_OFFSET }}
    >
      <div className="flex h-[52px] shrink-0 items-center justify-between bg-[#333333] px-4">
        <h2 className="text-[16px] font-medium text-fg">Chats</h2>
        <button type="button" className="flex items-center gap-1 text-[14px] text-mut hover:text-fg">
          All
          <ChevronDown size={16} />
        </button>
      </div>

      <div className="shrink-0 px-3 pb-1 pt-3">
        <div className="flex h-11 items-center gap-2 rounded-[8px] bg-[#3a3a3a] px-3">
          <Search size={16} className="shrink-0 text-mut" />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search users"
            className="h-full min-w-0 flex-1 bg-transparent text-[15px] text-fg outline-none placeholder:text-mut"
          />
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto pb-2 pt-1">
        {loading ? (
          <p className="px-4 py-8 text-center text-[14px] text-dim">Loading…</p>
        ) : (
          <>
            {filteredConversations.map((conversation) => (
              <button
                key={conversation.id}
                type="button"
                onClick={() => void openConversation(conversation)}
                className="flex h-[72px] w-full items-center gap-3 px-4 text-left transition-colors hover:bg-white/[0.04]"
              >
                <Avatar profile={conversation.other} size={40} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[15px] leading-5 text-fg">
                    <span className={conversation.unread ? "font-bold" : "font-medium"}>
                      {displayName(conversation.other)}
                    </span>
                    <span className="text-dim">
                      {" "}
                      • {conversation.last_message_at ? relativeTime(conversation.last_message_at) : "new"}
                    </span>
                  </span>
                  <span
                    className={`mt-0.5 block truncate text-[14px] leading-5 ${
                      conversation.unread ? "text-fg" : "text-[#a8a8a8]"
                    }`}
                  >
                    {conversation.last_message_preview ?? "No messages yet"}
                  </span>
                </span>
                {conversation.unread && <span className="h-2 w-2 shrink-0 rounded-full bg-danger" />}
              </button>
            ))}

            {showMemberList && (
              <>
                {filteredConversations.length > 0 && (
                  <p className="px-4 pb-1 pt-3 text-[12px] font-medium uppercase tracking-wide text-dim">
                    Start a chat
                  </p>
                )}
                {filteredMembers.length === 0 ? (
                  <p className="px-4 py-6 text-center text-[14px] text-dim">No conversations yet</p>
                ) : (
                  filteredMembers.slice(0, 25).map((member) => (
                    <button
                      key={member.member_id}
                      type="button"
                      onClick={() => void startChat(member)}
                      className="flex h-[60px] w-full items-center gap-3 px-4 text-left transition-colors hover:bg-white/[0.04]"
                    >
                      <Avatar profile={member} size={36} />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[15px] text-fg">{displayName(member)}</span>
                        {member.username && (
                          <span className="block truncate text-[13px] text-dim">@{member.username}</span>
                        )}
                      </span>
                    </button>
                  ))
                )}
              </>
            )}
          </>
        )}
      </div>
    </div>
  );
}
