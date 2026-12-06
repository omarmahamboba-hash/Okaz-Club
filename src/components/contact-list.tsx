import { Phone } from "lucide-react";
import { contacts, formatPhone, whatsappLink } from "@/content/site";
import { WhatsAppIcon } from "./brand";

/** أرقام فريق الانتساب: الرقم مقروءًا (41 95 91 25) + واتساب واتصال مباشر */
export function ContactList({ tone = "light" }: { tone?: "light" | "dark" }) {
  const dark = tone === "dark";
  return (
    <ul className="space-y-2">
      {contacts.map((c) => (
        <li key={c.wa} className={`flex items-center gap-2 rounded-2xl py-2 ps-4 pe-2 ${dark ? "bg-paper/5 ring-1 ring-paper/10" : "bg-paper ring-1 ring-brand/8"}`}>
          <span dir="ltr" className={`flex-1 text-end font-semibold tracking-wide tabular-nums ${dark ? "text-paper/85" : "text-ink"}`}>
            {formatPhone(c.label)}
          </span>
          <a
            href={whatsappLink(c.wa)}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`واتساب ${c.label}`}
            title="واتساب"
            className="grid size-10 touch-manipulation place-items-center rounded-full bg-[#1f8f4e] text-white transition hover:bg-[#187a41] active:scale-95"
          >
            <WhatsAppIcon className="size-5" />
          </a>
          <a
            href={`tel:+${c.wa}`}
            aria-label={`اتصال ${c.label}`}
            title="اتصال"
            className={`grid size-10 touch-manipulation place-items-center rounded-full transition active:scale-95 ${dark ? "bg-paper/10 text-paper hover:bg-paper/20" : "bg-sand text-brand hover:bg-brand hover:text-paper"}`}
          >
            <Phone className="size-4" />
          </a>
        </li>
      ))}
    </ul>
  );
}
