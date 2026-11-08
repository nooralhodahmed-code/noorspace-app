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
};

export default function JoinButton({ communityId, slug, isLoggedIn, isMember, priceLabel }: Props) {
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
    return (
      <Link href="/login" className="sk-btn sk-btn-accent h-12 w-full">
        Join group{priceLabel ? ` · ${priceLabel}` : ""}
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

    const { error } = await supabase.from("memberships").insert({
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
