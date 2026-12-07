"use client";

import { useFormStatus } from "react-dom";
import { Loader2 } from "lucide-react";
import { switchProfile } from "@/app/actions/profile";
import { cn } from "@/lib/utils";

type Props = {
  active: string;
  profiles: readonly { id: string; label: string }[];
};

function ProfileOptions({ active, profiles }: Props) {
  const { pending } = useFormStatus();
  return profiles.map(({ id, label }) => (
    <button
      key={id}
      name="profile"
      value={id}
      type="submit"
      aria-pressed={id === active}
      disabled={pending || id === active}
      className={cn(
        "flex min-h-10 items-center justify-center gap-1 whitespace-nowrap rounded-xl px-2.5 text-xs font-semibold transition-colors sm:px-3.5",
        id === active ? "bg-primary/15 text-primary" : "text-muted hover:bg-card-hover hover:text-foreground"
      )}
    >
      {pending && id !== active && <Loader2 aria-hidden className="h-3.5 w-3.5 animate-spin" />}
      {label}
    </button>
  ));
}

export default function ProfileSwitcher(props: Props) {
  return (
    <form action={switchProfile} aria-label="Chuyển hồ sơ" className="flex rounded-2xl border border-border bg-surface p-1">
      <ProfileOptions {...props} />
    </form>
  );
}
