"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { feeText, membershipFee } from "@/content/site";

/** رسوم الانتساب + أرقام الدفع، مع نسخ بلمسة */
export function FeeBox({ compact = false }: { compact?: boolean }) {
  const [copied, setCopied] = useState<string | null>(null);

  async function copy(n: string) {
    try {
      await navigator.clipboard.writeText(n);
      setCopied(n);
      setTimeout(() => setCopied((c) => (c === n ? null : c)), 1800);
    } catch {}
  }

  return (
    <div className={`rounded-3xl border border-gold/40 bg-gold-soft/25 ${compact ? "p-4" : "p-6"}`}>
      <div className="flex items-baseline justify-between gap-3">
        <p className="text-sm font-semibold text-ink/70">
          رسوم الانتساب <span className="text-xs font-normal text-ink/45">· للموسم كاملًا</span>
        </p>
        <p className="shrink-0 font-display text-2xl font-black whitespace-nowrap text-brand">{feeText}</p>
      </div>
      <ul className="mt-3 grid grid-cols-2 gap-2">
        {membershipFee.methods.map((m) => (
          <li key={m.number}>
            <button
              type="button"
              onClick={() => copy(m.number)}
              aria-label={`نسخ رقم ${m.name} ${m.number}`}
              className="flex w-full items-center justify-between gap-2 rounded-2xl bg-paper px-3.5 py-2.5 text-start transition hover:ring-1 hover:ring-brand/25 active:scale-[0.98]"
            >
              <span className="min-w-0">
                <span className="block text-[11px] text-ink/50">{m.name}</span>
                <span dir="ltr" className="block font-semibold tabular-nums text-ink">
                  {m.number}
                </span>
              </span>
              {copied === m.number ? <Check className="size-4 shrink-0 text-[#1f8f4e]" /> : <Copy className="size-4 shrink-0 text-ink/35" />}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
