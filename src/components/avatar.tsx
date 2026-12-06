import Image from "next/image";
import type { Leader } from "@/content/leaders";

/** صورة القائد، أو الحرف الأول من اسمه بخط المخطوطات إن لم تُنشر صورته */
export function Avatar({
  leader,
  className = "",
  sizes = "64px",
  shape = "rounded-full",
}: {
  leader: Leader;
  className?: string;
  sizes?: string;
  shape?: string;
}) {
  return (
    <span className={`relative @container inline-grid shrink-0 place-items-center overflow-hidden bg-gradient-to-br from-brand to-[#472319] ${shape} ${className}`}>
      {leader.photo ? (
        <Image src={leader.photo} alt={leader.name} fill sizes={sizes} className="object-cover" />
      ) : (
        <span aria-label={leader.name} role="img" className="font-display text-[42cqw] leading-none font-extrabold text-gold">
          {leader.name.replace(/^ال/, "").charAt(0)}
        </span>
      )}
    </span>
  );
}
