"use client";

import { dotClass } from "@/lib/members";
import { useHousehold } from "./household-provider";

/** Punto de color + nombre de la persona. */
export function PersonTag({ userId, className = "" }: { userId: string; className?: string }) {
  const { memberById } = useHousehold();
  const member = memberById.get(userId);
  return (
    <span className={`inline-flex items-center gap-1.5 ${className}`}>
      <span aria-hidden className={`size-2 shrink-0 rounded-full ${member ? dotClass[member.color] : "bg-muted"}`} />
      {member?.display_name ?? "—"}
    </span>
  );
}

/** Selector de persona con los colores de cada una. */
export function PersonPicker({
  value,
  onChange,
  label,
}: {
  value: string;
  onChange: (userId: string) => void;
  label: string;
}) {
  const { members } = useHousehold();
  return (
    <div role="radiogroup" aria-label={label} className="grid grid-cols-2 gap-2">
      {members.map((m) => {
        const selected = value === m.user_id;
        return (
          <button
            key={m.user_id}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => onChange(m.user_id)}
            className={`flex h-11 items-center justify-center gap-2 rounded-xl border text-sm font-medium transition ${
              selected ? "border-foreground/40 bg-surface-2" : "border-border text-muted"
            }`}
          >
            <span aria-hidden className={`size-2.5 rounded-full ${dotClass[m.color]}`} />
            <span className="truncate">{m.display_name}</span>
          </button>
        );
      })}
    </div>
  );
}
