"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  Check,
  CheckCheck,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Expand,
  Loader2,
  Mail,
  Mic,
  Minimize2,
  MoreHorizontal,
  Paperclip,
  Pencil,
  Pin,
  PinOff,
  Search,
  Send,
  Smile,
  Trash2,
  User,
  X,
} from "lucide-react";
import EmojiPicker, { Theme } from "emoji-picker-react";
import GifPicker from "./GifPicker";
import ChatVoiceNote from "./ChatVoiceNote";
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
  pinned_at?: string | null;
  edited_at?: string | null;
  created_at: string;
};

const MESSAGE_COLUMNS =
  "id, sender_id, content, image_url, audio_url, delivered_at, read_at, pinned_at, edited_at, created_at";

const MAX_PINS = 3;
const CHAT_FILTER_KEY = "noorspace.chat.filter";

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
      className="flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#df1a1a] avatar-shell text-[12px] font-medium text-white"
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
  const [requestingMic, setRequestingMic] = useState(false);
  const [emojiOpen, setEmojiOpen] = useState(false);
  const [gifOpen, setGifOpen] = useState(false);
  const [menuFor, setMenuFor] = useState<string | null>(null);
  const [menuPos, setMenuPos] = useState<{ top: number; left: number } | null>(null);
  const [expanded, setExpanded] = useState(false);
  const [actionsOpen, setActionsOpen] = useState(false);
  const [listFilter, setListFilter] = useState<"all" | "unread">("all");
  const [filterOpen, setFilterOpen] = useState(false);
  const [pinnedIndex, setPinnedIndex] = useState(0);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editText, setEditText] = useState("");
  const longPressRef = useRef<number | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const cancelledRef = useRef(false);
  const timerRef = useRef<number | null>(null);

  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(CHAT_FILTER_KEY);
      if (saved === "unread" || saved === "all") setListFilter(saved);
    } catch {
      // localStorage can be unavailable in private modes; keep the default.
    }
  }, []);
  /* eslint-enable react-hooks/set-state-in-effect */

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

  // Sending bumps conversations.last_message_at, so the sender has to move their own
  // last_read_at with it — otherwise their own message lights the chat dot for them. The
  // stamp uses the message's own created_at, so client clock skew cannot leave a dot behind.
  const stampOwnRead = useCallback(
    async (conversationId: string, readAt: string) => {
      if (!viewerId) return;
      await supabase
        .from("conversation_participants")
        .update({ last_read_at: readAt })
        .eq("conversation_id", conversationId)
        .eq("user_id", viewerId);
    },
    [supabase, viewerId]
  );

  useEffect(() => {
    if (!menuFor && !actionsOpen && !filterOpen) return;
    const onDown = (event: MouseEvent) => {
      const target = event.target as HTMLElement | null;
      if (!target?.closest("[data-message-menu]")) setMenuFor(null);
      if (!target?.closest("[data-chat-actions]")) setActionsOpen(false);
      if (!target?.closest("[data-chat-filter]")) setFilterOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [menuFor, actionsOpen, filterOpen]);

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
        const mine = message.sender_id === viewerId;

        if (active?.id === message.conversation_id) {
          setMessages((current) => (current.some((row) => row.id === message.id) ? current : [...current, message]));
          // Only stamp "read" while the window is actually in front of the member;
          // otherwise the message stays at "delivered" until they come back.
          if (!mine && document.visibilityState === "visible") {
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
                  // Your own message can never be unread for you, whatever thread is open.
                  unread: mine ? row.unread : active?.id !== row.id,
                }
              : row
          )
        );
      })
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "messages" }, (payload) => {
        const message = payload.new as Message & { is_deleted?: boolean };
        setMessages((current) => {
          if (message.is_deleted) return current.filter((row) => row.id !== message.id);
          return current.map((row) =>
            row.id === message.id
              ? {
                  ...row,
                  content: message.content,
                  image_url: message.image_url,
                  audio_url: message.audio_url,
                  delivered_at: message.delivered_at,
                  read_at: message.read_at,
                  pinned_at: message.pinned_at,
                  edited_at: message.edited_at,
                }
              : row
          );
        });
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
    void stampOwnRead(active.id, (data as Message).created_at);
  };

  const stopRecording = (cancel = false) => {
    cancelledRef.current = cancel;
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    const recorder = recorderRef.current;
    if (recorder && recorder.state !== "inactive") recorder.stop();
  };

  const startRecording = async () => {
    if (!active || !viewerId || sending || recording || requestingMic) return;
    setSendError("");
    if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
      setSendError("This browser cannot record audio.");
      return;
    }
    setRequestingMic(true);
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch (caught) {
      setRequestingMic(false);
      const name = caught instanceof Error ? caught.name : "";
      setSendError(
        name === "NotFoundError" || name === "DevicesNotFoundError"
          ? "No microphone was found. Connect one and try again."
          : name === "NotReadableError"
            ? "The microphone is being used by another app."
            : "Microphone access is blocked. Allow the microphone to record a voice message."
      );
      return;
    }
    setRequestingMic(false);

    try {
      const candidates = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg"];
      const mimeType =
        typeof MediaRecorder.isTypeSupported === "function"
          ? candidates.find((type) => MediaRecorder.isTypeSupported(type))
          : undefined;
      const recorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
      chunksRef.current = [];
      cancelledRef.current = false;
      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) chunksRef.current.push(event.data);
      };
      recorder.onstop = () => {
        stream.getTracks().forEach((track) => track.stop());
        const blob = new Blob(chunksRef.current, { type: recorder.mimeType || "audio/webm" });
        chunksRef.current = [];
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
      stream.getTracks().forEach((track) => track.stop());
      setSendError("Could not start recording on this device.");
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
    void stampOwnRead(active.id, (data as Message).created_at);
  };

  const sendGif = async (url: string) => {
    if (!active || !viewerId) return;
    setGifOpen(false);
    setSending(true);
    const { data, error } = await supabase
      .from("messages")
      .insert({
        conversation_id: active.id,
        sender_id: viewerId,
        content: "GIF",
        image_url: url,
        type: "gif",
      })
      .select(MESSAGE_COLUMNS)
      .single();
    setSending(false);
    if (error || !data) {
      setSendError(friendlyDbError(error?.message));
      return;
    }
    setMessages((current) => [...current, data as Message]);
    void stampOwnRead(active.id, (data as Message).created_at);
  };

  const startEdit = (message: Message) => {
    setMenuFor(null);
    setEditingId(message.id);
    setEditText(message.content);
  };

  // Opens the message menu next to the bubble, clamped so it never leaves the
  // chat panel (long-press can fire near the top/bottom edge of the thread).
  const openMessageMenu = (anchor: HTMLElement | null, messageId: string, mine: boolean) => {
    if (!anchor) return;
    const rect = anchor.getBoundingClientRect();
    const bounds = listRef.current?.getBoundingClientRect() ?? panelRef.current?.getBoundingClientRect();
    const width = 176;
    const height = 132;
    const pad = 8;
    const minLeft = (bounds?.left ?? 0) + pad;
    const maxLeft = Math.max(minLeft, (bounds?.right ?? window.innerWidth) - width - pad);
    const preferredLeft = mine ? rect.right - width : rect.left;
    const left = Math.min(Math.max(preferredLeft, minLeft), maxLeft);
    const minTop = (bounds?.top ?? 0) + pad;
    const maxBottom = (bounds?.bottom ?? window.innerHeight) - pad;
    // Open below the bubble, but flip above when the message sits near the bottom.
    let top = rect.bottom + 6;
    if (top + height > maxBottom) top = rect.top - height - 6;
    top = Math.min(Math.max(top, minTop), Math.max(minTop, maxBottom - height));
    setMenuPos({ top, left });
    setMenuFor(messageId);
  };

  const saveEdit = async () => {
    if (!editingId) return;
    const content = editText.trim();
    if (!content) return;
    const id = editingId;
    setEditingId(null);
    const { error } = await supabase
      .from("messages")
      .update({ content, edited_at: new Date().toISOString() })
      .eq("id", id)
      .eq("sender_id", viewerId ?? "");
    if (error) {
      setSendError(friendlyDbError(error.message));
      return;
    }
    setMessages((current) =>
      current.map((row) =>
        row.id === id ? { ...row, content, edited_at: new Date().toISOString() } : row
      )
    );
  };

  const removeMessage = async (message: Message) => {
    setMenuFor(null);
    const { error } = await supabase.from("messages").update({ is_deleted: true }).eq("id", message.id);
    if (error) {
      setSendError(friendlyDbError(error.message));
      return;
    }
    setMessages((current) => current.filter((row) => row.id !== message.id));
  };

  const togglePin = async (message: Message) => {
    setMenuFor(null);
    const nextPinned = message.pinned_at ? null : new Date().toISOString();
    if (nextPinned && messages.filter((row) => row.pinned_at).length >= MAX_PINS) {
      setSendError(`You can pin up to ${MAX_PINS} messages in a chat.`);
      return;
    }
    setSendError("");
    const { error } = await supabase.from("messages").update({ pinned_at: nextPinned }).eq("id", message.id);
    if (error) {
      setSendError(friendlyDbError(error.message));
      return;
    }
    setMessages((current) =>
      current.map((row) => (row.id === message.id ? { ...row, pinned_at: nextPinned } : row))
    );
    setPinnedIndex(0);
  };

  const markConversationUnread = async () => {
    setActionsOpen(false);
    if (!active || !viewerId) return;
    await supabase
      .from("conversation_participants")
      .update({ last_read_at: null })
      .eq("conversation_id", active.id)
      .eq("user_id", viewerId);
    setConversations((current) =>
      current.map((row) => (row.id === active.id ? { ...row, unread: true } : row))
    );
    onClose();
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
    void stampOwnRead(active.id, (data as Message).created_at);
  };

  const needle = query.trim().toLowerCase();
  const filteredMembers = members.filter((member) => displayName(member).toLowerCase().includes(needle));
  const filteredConversations = conversations.filter(
    (conversation) =>
      (listFilter === "all" || conversation.unread) &&
      displayName(conversation.other).toLowerCase().includes(needle)
  );
  const showMemberList = listFilter === "all" && (conversations.length === 0 || needle.length > 0);

  if (active) {
    const otherName = displayName(active.other);
    const pinnedMessages = messages
      .filter((message) => Boolean(message.pinned_at))
      .sort((a, b) => (a.pinned_at ?? "").localeCompare(b.pinned_at ?? ""));
    const pinnedPosition = Math.min(pinnedIndex, Math.max(0, pinnedMessages.length - 1));
    const pinnedMessage = pinnedMessages[pinnedPosition] ?? null;
    const pinnedPreview = (message: Message) =>
      message.audio_url ? "Voice message" : message.image_url ? "GIF" : message.content;
    return (
      <div className={`fixed inset-0 z-[90] flex items-center justify-center bg-black/50 ${expanded ? "p-0" : "p-4"}`}>
        <div
          ref={panelRef}
          className={`flex flex-col overflow-hidden bg-surface shadow-[0_24px_70px_rgba(0,0,0,0.6)] ${
            expanded ? "h-full w-full rounded-none" : "max-h-[86vh] w-[630px] max-w-full rounded-[8px]"
          }`}
        >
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
              <button
                type="button"
                onClick={() => setExpanded((value) => !value)}
                aria-label={expanded ? "Collapse chat" : "Expand"}
                aria-pressed={expanded}
                className="flex h-9 w-9 items-center justify-center rounded-full hover:bg-white/[0.06] hover:text-fg"
              >
                {expanded ? <Minimize2 size={18} /> : <Expand size={18} />}
              </button>
              <div className="relative" data-chat-actions>
                <button
                  type="button"
                  onClick={() => setActionsOpen((value) => !value)}
                  aria-label="Chat actions"
                  aria-expanded={actionsOpen}
                  className="flex h-9 w-9 items-center justify-center rounded-full hover:bg-white/[0.06] hover:text-fg"
                >
                  <MoreHorizontal size={18} />
                </button>
                {actionsOpen && (
                  <div className="absolute right-0 top-10 z-30 w-[196px] overflow-hidden rounded-[8px] border border-white/[0.06] bg-[#2b2b2b] py-1 shadow-[0_18px_50px_rgba(0,0,0,0.55)]">
                    {active.other?.username && (
                      <Link
                        href={`/@${active.other.username}`}
                        onClick={() => setActionsOpen(false)}
                        className="flex w-full items-center gap-2 px-3 py-2 text-left text-[14px] text-fg hover:bg-white/[0.06]"
                      >
                        <User size={15} /> View profile
                      </Link>
                    )}
                    <button
                      type="button"
                      onClick={() => void markConversationUnread()}
                      className="flex w-full items-center gap-2 px-3 py-2 text-left text-[14px] text-fg hover:bg-white/[0.06]"
                    >
                      <Mail size={15} /> Mark as unread
                    </button>
                  </div>
                )}
              </div>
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

          {pinnedMessage && (
            <div className="flex shrink-0 items-center gap-2 border-b border-white/[0.06] bg-[#2f2f2f] px-3 py-2 text-[13px]">
              <Pin size={14} className="shrink-0 text-accent" />
              <button
                type="button"
                onClick={() =>
                  document
                    .querySelector(`[data-message-id="${pinnedMessage.id}"]`)
                    ?.scrollIntoView({ block: "center", behavior: "smooth" })
                }
                className="min-w-0 flex-1 truncate text-left text-fg hover:underline"
              >
                <span className="text-dim">
                  {pinnedMessage.sender_id === viewerId ? "You" : otherName}:{" "}
                </span>
                {pinnedPreview(pinnedMessage)}
              </button>

              {pinnedMessages.length > 1 && (
                <span className="flex shrink-0 items-center gap-1 text-[12px] text-dim">
                  <button
                    type="button"
                    aria-label="Previous pinned message"
                    onClick={() =>
                      setPinnedIndex(
                        (pinnedPosition - 1 + pinnedMessages.length) % pinnedMessages.length
                      )
                    }
                    className="flex h-6 w-6 items-center justify-center rounded-full hover:bg-white/[0.08] hover:text-fg"
                  >
                    <ChevronLeft size={14} />
                  </button>
                  <span className="tabular-nums">
                    {pinnedPosition + 1}/{pinnedMessages.length}
                  </span>
                  <button
                    type="button"
                    aria-label="Next pinned message"
                    onClick={() => setPinnedIndex((pinnedPosition + 1) % pinnedMessages.length)}
                    className="flex h-6 w-6 items-center justify-center rounded-full hover:bg-white/[0.08] hover:text-fg"
                  >
                    <ChevronRight size={14} />
                  </button>
                </span>
              )}

              <button
                type="button"
                onClick={() => void togglePin(pinnedMessage)}
                aria-label="Unpin message"
                className="shrink-0 text-mut hover:text-fg"
              >
                <X size={14} />
              </button>
            </div>
          )}

          <div
            ref={listRef}
            className="min-h-0 flex-1 overflow-y-auto px-4 pb-3"
            onScroll={() => setMenuFor(null)}
          >
            {messages.length === 0 ? (
              <p className="pt-16 text-center text-[14px] text-dim">No messages yet. Say hello.</p>
            ) : (
              <>
                <p className="py-4 text-center text-[13px] text-dim">{dayLabel(messages[0].created_at)}</p>
                {messages.map((message) => {
                  const mine = message.sender_id === viewerId;
                  const author = mine ? viewerProfile : active.other;
                  const authorLabel = mine ? "You" : otherName;
                  const avatarName = mine ? displayName(viewerProfile) : otherName;
                  const canEditText = mine && !message.audio_url && !message.image_url;
                  const menuOpen = menuFor === message.id;
                  const editing = editingId === message.id;
                  return (
                    <div
                      key={message.id}
                      data-message-id={message.id}
                      className={`group relative mt-3 flex gap-2 ${mine ? "flex-row-reverse" : ""}`}
                      onTouchStart={() => {
                        longPressRef.current = window.setTimeout(() => {
                          const anchor = document.querySelector<HTMLElement>(
                            `[data-menu-anchor="${message.id}"]`
                          );
                          openMessageMenu(anchor, message.id, mine);
                        }, 550);
                      }}
                      onTouchEnd={() => {
                        if (longPressRef.current) {
                          window.clearTimeout(longPressRef.current);
                          longPressRef.current = null;
                        }
                      }}
                      onTouchMove={() => {
                        if (longPressRef.current) {
                          window.clearTimeout(longPressRef.current);
                          longPressRef.current = null;
                        }
                      }}
                    >
                      <Avatar profile={author} size={32} name={avatarName} />
                      <div
                        className={`flex min-w-0 max-w-[78%] flex-col ${mine ? "items-end" : "items-start"}`}
                      >
                        <div className="flex items-baseline gap-2 px-1">
                          <span className="text-[13px] font-medium text-[#c9c9c9]">{authorLabel}</span>
                        </div>

                        <div
                          className={`mt-1 flex w-full items-start gap-1 ${
                            mine ? "flex-row-reverse" : ""
                          }`}
                        >
                          <div
                            className={`max-w-full rounded-[10px] px-3 py-2 ${
                              mine ? "bg-[#1f5f47]" : "bg-[#333333]"
                            }`}
                          >
                          {editing ? (
                            <div className="w-[260px] max-w-full">
                              <textarea
                                value={editText}
                                onChange={(event) => setEditText(event.target.value)}
                                rows={2}
                                autoFocus
                                className="w-full resize-none bg-transparent text-[15px] leading-6 text-fg outline-none"
                                onKeyDown={(event) => {
                                  if (event.key === "Enter" && !event.shiftKey) {
                                    event.preventDefault();
                                    void saveEdit();
                                  }
                                  if (event.key === "Escape") setEditingId(null);
                                }}
                              />
                              <div className="mt-1 flex justify-end gap-3 text-[13px]">
                                <button
                                  type="button"
                                  onClick={() => setEditingId(null)}
                                  className="text-mut hover:text-fg"
                                >
                                  Cancel
                                </button>
                                <button
                                  type="button"
                                  onClick={() => void saveEdit()}
                                  disabled={!editText.trim()}
                                  className="font-semibold text-accent hover:underline disabled:opacity-40"
                                >
                                  Save
                                </button>
                              </div>
                            </div>
                          ) : message.audio_url ? (
                            <ChatVoiceNote src={message.audio_url} />
                          ) : message.image_url ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={message.image_url}
                              alt=""
                              loading="lazy"
                              className="max-h-[280px] rounded-lg object-cover"
                            />
                          ) : (
                            <p className="whitespace-pre-wrap text-[15px] leading-6 text-fg">{message.content}</p>
                          )}

                            <div className="mt-0.5 flex items-center justify-end gap-1 text-[10px] text-white/60">
                              {message.edited_at && <span>Edited</span>}
                              <span className="tabular-nums">{clock(message.created_at)}</span>
                              {mine &&
                                (message.read_at ? (
                                  <CheckCheck size={13} className="text-[#53bdeb]" aria-label="Read" />
                                ) : message.delivered_at ? (
                                  <CheckCheck size={13} className="text-white/70" aria-label="Delivered" />
                                ) : (
                                  <Check size={13} className="text-white/70" aria-label="Sent" />
                                ))}
                            </div>
                          </div>

                          <button
                            type="button"
                            data-message-menu
                            data-menu-anchor={message.id}
                            aria-label="Message actions"
                            aria-expanded={menuOpen}
                            onClick={(event) => {
                              if (menuOpen) {
                                setMenuFor(null);
                                return;
                              }
                              openMessageMenu(event.currentTarget, message.id, mine);
                            }}
                            className={`mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-mut transition-opacity hover:bg-white/[0.06] hover:text-fg ${
                              menuOpen ? "opacity-100" : "opacity-0 focus:opacity-100 group-hover:opacity-100"
                            }`}
                          >
                            <MoreHorizontal size={16} />
                          </button>
                        </div>

                        {!editing && message.pinned_at && (
                          <p className="mt-1 flex items-center gap-1 px-1 text-[11px] text-dim">
                            <Pin size={11} /> Pinned
                          </p>
                        )}
                      </div>

                      {menuOpen && menuPos && (
                        <div
                          data-message-menu
                          style={{ top: menuPos.top, left: menuPos.left }}
                          className="fixed z-[95] w-[176px] overflow-hidden rounded-[8px] border border-white/[0.06] bg-[#2b2b2b] py-1 shadow-[0_18px_50px_rgba(0,0,0,0.55)]"
                        >
                          {canEditText && (
                            <button
                              type="button"
                              onClick={() => startEdit(message)}
                              className="flex w-full items-center gap-2 px-3 py-2 text-left text-[14px] text-fg hover:bg-white/[0.06]"
                            >
                              <Pencil size={15} /> Edit
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => void togglePin(message)}
                            className="flex w-full items-center gap-2 px-3 py-2 text-left text-[14px] text-fg hover:bg-white/[0.06]"
                          >
                            {message.pinned_at ? (
                              <>
                                <PinOff size={15} /> Unpin
                              </>
                            ) : (
                              <>
                                <Pin size={15} /> Pin to top
                              </>
                            )}
                          </button>
                          {mine && (
                            <button
                              type="button"
                              onClick={() => void removeMessage(message)}
                              className="flex w-full items-center gap-2 px-3 py-2 text-left text-[14px] text-danger hover:bg-white/[0.06]"
                            >
                              <Trash2 size={15} /> Delete
                            </button>
                          )}
                        </div>
                      )}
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
                  disabled={sending || requestingMic}
                  aria-label="Record voice message"
                  className="shrink-0 text-mut hover:text-fg disabled:opacity-40"
                >
                  {requestingMic ? <Loader2 size={20} className="animate-spin" /> : <Mic size={20} />}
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

                  <div className="relative">
                    <button
                      type="button"
                      aria-label="Add emoji"
                      aria-expanded={emojiOpen}
                      onClick={() => {
                        setEmojiOpen((value) => !value);
                        setGifOpen(false);
                      }}
                      className={`hover:text-fg ${emojiOpen ? "text-fg" : ""}`}
                    >
                      <Smile size={18} />
                    </button>
                    {emojiOpen && (
                      <div className="absolute bottom-[42px] right-0 z-30 overflow-hidden rounded-lg shadow-[0_4px_8.4px_rgba(0,0,0,0.75)]">
                        <EmojiPicker
                          theme={Theme.DARK}
                          width={288}
                          height={370}
                          lazyLoadEmojis
                          previewConfig={{ showPreview: false }}
                          onEmojiClick={(emoji) => {
                            setText((value) => value + emoji.emoji);
                            setEmojiOpen(false);
                          }}
                        />
                      </div>
                    )}
                  </div>

                  <div className="relative">
                    <button
                      type="button"
                      aria-label="Add gif"
                      aria-expanded={gifOpen}
                      onClick={() => {
                        setGifOpen((value) => !value);
                        setEmojiOpen(false);
                      }}
                      className={`flex h-[18px] w-[18px] items-center justify-center text-[10px] font-extrabold leading-none tracking-tight hover:text-fg ${gifOpen ? "text-fg" : ""}`}
                    >
                      GIF
                    </button>
                    {gifOpen && (
                      <div className="absolute bottom-[42px] right-0 z-30">
                        <GifPicker onPick={(url) => void sendGif(url)} />
                      </div>
                    )}
                  </div>

                  <button
                    type="button"
                    aria-label="Send"
                    onClick={() => void send()}
                    disabled={sending || !text.trim()}
                    className="flex h-8 w-8 items-center justify-center rounded-full bg-[#1b9e55] text-white hover:opacity-90 disabled:opacity-30"
                  >
                    <Send size={16} />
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
        <div className="relative" data-chat-filter>
          <button
            type="button"
            onClick={() => setFilterOpen((value) => !value)}
            aria-expanded={filterOpen}
            aria-label="Filter chats"
            className="flex items-center gap-1 text-[14px] text-mut hover:text-fg"
          >
            {listFilter === "all" ? "All" : "Unread"}
            <ChevronDown size={16} />
          </button>
          {filterOpen && (
            <div className="absolute right-0 top-7 z-30 w-[140px] overflow-hidden rounded-[8px] border border-white/[0.06] bg-[#2b2b2b] py-1 shadow-[0_18px_50px_rgba(0,0,0,0.55)]">
              {(["all", "unread"] as const).map((value) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => {
                    setListFilter(value);
                    setFilterOpen(false);
                    try {
                      window.localStorage.setItem(CHAT_FILTER_KEY, value);
                    } catch {
                      // ignore storage failures
                    }
                  }}
                  className={`flex w-full items-center justify-between px-3 py-2 text-left text-[14px] hover:bg-white/[0.06] ${
                    listFilter === value ? "text-fg" : "text-[#c9c9c9]"
                  }`}
                >
                  {value === "all" ? "All" : "Unread"}
                  {listFilter === value && <span className="text-[12px]">✓</span>}
                </button>
              ))}
            </div>
          )}
        </div>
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
                ) : (                  filteredMembers.slice(0, 25).map((member) => (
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
