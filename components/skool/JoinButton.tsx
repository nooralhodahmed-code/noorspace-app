"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Loader2 } from "lucide-react";
import { createClient } from "@/utils/supabase/client";

type Props = {
  communityId: string;
  slug: string;
  isLoggedIn: boolean;
  isMember: boolean;
  inviteToken?: string | null;
  label?: string;
  /** "auto" joins right away, "approval" leaves the person pending until the creator decides. */
  joinMode?: string | null;
  /** active / pending / cancelled / expired / banned, or null when there is no row. */
  membershipStatus?: string | null;
};

export default function JoinButton({
  communityId,
  slug,
  isLoggedIn,
  isMember,
  inviteToken = null,
  label = "JOIN FOR FREE",
  joinMode = "auto",
  membershipStatus = null,
}: Props) {
  const router = useRouter();
  const supabase = createClient();
  const [state, setState] = useState<"idle" | "loading" | "error">("idle");

  const needsApproval = joinMode === "approval";
  const ctaLabel = needsApproval ? "REQUEST TO JOIN" : label;

  if (isMember) {
    return (
      <Link
        href={`/${slug}`}
        className="flex h-12 w-full items-center justify-center rounded-[4px] border-[0.8px] border-[#444] bg-[#f5d97b] text-[16px] font-bold text-[#222]"
      >
        Open community
      </Link>
    );
  }

  if (membershipStatus === "pending") {
    return (
      <button
        type="button"
        disabled
        className="flex h-12 w-full cursor-default items-center justify-center rounded-[4px] border-[0.8px] border-[#444] bg-[#333] text-[16px] font-bold text-[#909090]"
      >
        REQUEST PENDING
      </button>
    );
  }

  if (membershipStatus === "banned") {
    return (
      <button
        type="button"
        disabled
        className="flex h-12 w-full cursor-default items-center justify-center rounded-[4px] border-[0.8px] border-[#444] bg-[#333] text-[16px] font-bold text-[#909090]"
      >
        YOU CANNOT JOIN
      </button>
    );
  }

  if (!isLoggedIn) {
    const next = inviteToken ? `/${slug}?invite=${encodeURIComponent(inviteToken)}&join=1` : `/${slug}?join=1`;
    return (
      <Link
        href={`/signup/create?next=${encodeURIComponent(next)}`}
        className="flex h-12 w-full items-center justify-center rounded-[4px] border-[0.8px] border-[#444] bg-[#f5d97b] text-[16px] font-bold text-[#222]"
      >
        {ctaLabel}
      </Link>
    );
  }

  const join = async () => {
    setState("loading");
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      router.push("/login");
      return;
    }

    // Idempotent: the database keeps one membership per (community, member), so a
    // double click or an already-joined account never inflates the member count.
    const { error } = inviteToken
      ? await supabase.rpc("redeem_invite", { p_token: inviteToken })
      : await supabase.rpc("join_community", { p_community_id: communityId });

    if (error) {
      setState("error");
      return;
    }

    setState("idle");
    router.refresh();
  };

    return (
      <button
        type="button"
        onClick={join}
        disabled={state === "loading"}
        className="flex h-12 w-full items-center justify-center gap-2 rounded-[4px] border-[0.8px] border-[#444] bg-[#f5d97b] text-[16px] font-bold text-[#222] disabled:opacity-60"
      >
        {state === "loading" && <Loader2 size={16} className="animate-spin" />}
        {state === "error" ? "TRY AGAIN" : ctaLabel}
      </button>
    );
}
