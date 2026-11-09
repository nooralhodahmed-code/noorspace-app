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
  priceLabel?: string;
  inviteToken?: string | null;
};

export default function JoinButton({ communityId, slug, isLoggedIn, isMember, priceLabel, inviteToken = null }: Props) {
  const router = useRouter();
  const supabase = createClient();
  const [state, setState] = useState<"idle" | "loading" | "error">("idle");

  if (isMember) {
    return (
      <Link href={`/${slug}`} className="sk-btn sk-btn-accent h-12 w-full">
        Open community
      </Link>
    );
  }

  if (!isLoggedIn) {
    const next = inviteToken ? `/${slug}?invite=${encodeURIComponent(inviteToken)}&join=1` : `/${slug}?join=1`;
    return (
      <div className="space-y-2">
        <Link href={`/signup/create?next=${encodeURIComponent(next)}`} className="sk-btn sk-btn-accent h-12 w-full">
          Join group{priceLabel ? ` · ${priceLabel}` : ""}
        </Link>
        <p className="text-center text-[12px] text-dim">
          Already have an account?{" "}
          <Link href={`/login?next=${encodeURIComponent(next)}`} className="font-semibold text-white hover:underline">
            Log in
          </Link>
        </p>
      </div>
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

    const { error } = inviteToken
      ? await supabase.rpc("redeem_invite", { p_token: inviteToken })
      : await supabase.from("memberships").insert({
          community_id: communityId,
          member_id: user.id,
          status: "active",
        });

    if (error && error.code !== "23505") {
      setState("error");
      return;
    }

    setState("idle");
    router.refresh();
  };

  return (
    <button type="button" onClick={join} disabled={state === "loading"} className="sk-btn sk-btn-accent h-12 w-full">
      {state === "loading" && <Loader2 size={16} className="animate-spin" />}
      {state === "error" ? "Try again" : `Join group${priceLabel ? ` · ${priceLabel}` : ""}`}
    </button>
  );
}
