"use client";

import { useEffect } from "react";
import { createClient } from "@/utils/supabase/client";

/**
 * WhatsApp-style delivery receipts.
 *
 * While a signed-in member has the app open (any page — the top bar is always
 * mounted), every incoming message that has not been delivered yet gets a
 * `delivered_at` timestamp. The sender's chat window listens to those UPDATE
 * events and turns the single grey check into two grey checks. Opening the
 * conversation itself stamps `read_at` (two blue checks).
 */
export default function ChatDeliveryWatcher() {
  useEffect(() => {
    const supabase = createClient();
    let userId: string | null = null;
    let cancelled = false;

    const markDelivered = async (conversationId: string) => {
      if (!userId) return;
      await supabase
        .from("messages")
        .update({ delivered_at: new Date().toISOString() })
        .eq("conversation_id", conversationId)
        .neq("sender_id", userId)
        .is("delivered_at", null);
    };

    const markPendingDelivered = async () => {
      if (!userId) return;
      const { data } = await supabase
        .from("messages")
        .select("conversation_id")
        .neq("sender_id", userId)
        .is("delivered_at", null)
        .limit(200);
      const conversationIds = Array.from(
        new Set(((data ?? []) as Array<{ conversation_id: string }>).map((row) => row.conversation_id))
      );
      for (const id of conversationIds) await markDelivered(id);
    };

    const channel = supabase
      .channel("chat-delivery")
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "messages" }, (payload) => {
        const message = payload.new as { conversation_id?: string; sender_id?: string };
        if (!message.conversation_id || message.sender_id === userId) return;
        void markDelivered(message.conversation_id);
      })
      .subscribe();

    const start = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (cancelled || !user) return;
      userId = user.id;
      await markPendingDelivered();
    };

    void start();

    return () => {
      cancelled = true;
      void supabase.removeChannel(channel);
    };
  }, []);

  return null;
}
