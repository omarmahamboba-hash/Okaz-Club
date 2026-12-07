"use client";

import { forwardRef } from "react";
import { Lalezar } from "next/font/google";
import { cardContacts, club } from "@/content/site";
import type { Member } from "@/lib/membership";
import { QrCode } from "@/components/qr";

/** خط العنوان الثقيل كما في البطاقة الرسمية */
const display = Lalezar({ subsets: ["arabic"], weight: "400", display: "swap", preload: false });

/** وحدة القياس: التصميم الأصلي 1080×1500، وكل شيء يتناسب مع عرض البطاقة */
const u = (n: number) => `calc(${n} * 100cqw / 1080)`;

const BROWN = "#742c05";
const PAPER = "#f8f8fa";

export function formatJoinDate(iso: string) {
  return new Intl.DateTimeFormat("fr-FR", { day: "2-digit", month: "2-digit", year: "numeric", timeZone: "Africa/Nouakchott" }).format(new Date(iso));
}

/**
 * بطاقة الانتساب — نسخة مطابقة للتصميم الرسمي للنادي.
 * تُرسم بنسبة ثابتة وتتكيّف مع أي عرض، وتُصدَّر صورةً بدقة 1080×1500.
 */
type CardProps = {
  member: Member;
  /** ختم «عضو مؤكَّد» بعد قبول الدفع، ويظهر في الصورة المحفوظة أيضًا */
  verified?: boolean;
  /** تشغيل حركة الختم (أول مرة فقط) */
  stampMotion?: boolean;
};

/** رابط صفحة التحقق الذي يحمله رمز QR */
export function verifyUrl(id: string, code: string) {
  const origin = typeof window === "undefined" ? "" : window.location.origin;
  return `${origin}/verify?n=${id}&c=${code}`;
}

export const MemberCard = forwardRef<HTMLDivElement, CardProps>(function MemberCard({ member, verified = false, stampMotion = false }, ref) {
  const rows: [string, string, boolean?][] = [
    ["الاســـــم", member.fullName],
    ["التخـــصص", member.department],
    ["رقم الهاتـف", member.phone, true],
    ["تاريخ الانتساب", formatJoinDate(member.createdAt), true],
  ];

  return (
    <div
      ref={ref}
      role="img"
      aria-label={`بطاقة انتساب ${member.fullName}، الرقم التسلسلي ${member.id}${verified ? "، عضو مؤكَّد" : ""}`}
      className="relative aspect-[1080/1500] w-full overflow-hidden text-[#111] select-none [container-type:inline-size]"
      style={{ background: PAPER, boxShadow: `inset ${u(3)} 0 0 ${BROWN}, inset ${u(-3)} 0 0 ${BROWN}` }}
    >
      {/* الأشرطة البنية العلوية والسفلية */}
      <svg aria-hidden viewBox="0 0 1080 1500" className="absolute inset-0 size-full">
        <polygon points="39,0 1021,0 977,95 83,95" fill={BROWN} />
        <polyline points="10,1426 70,1364 1010,1364 1070,1424" fill="none" stroke={BROWN} strokeWidth="4" strokeLinejoin="miter" />
        <polygon points="80,1378 1004,1378 1068,1442 1068,1500 12,1500 12,1446" fill={BROWN} />
      </svg>

      {/* الترحيب */}
      <p className="absolute inset-x-0 text-center font-display font-bold text-white" style={{ top: u(14), fontSize: u(40), lineHeight: u(60) }}>
        مرحــــبا بكـــم في نـــادي عكـاظ الثقـافي
      </p>

      {/* العنوان */}
      <p className={`${display.className} absolute inset-x-0 text-center text-black`} style={{ top: u(150), fontSize: u(158), lineHeight: u(230) }}>
        بطاقة انتساب
      </p>

      {/* الشعار */}
      <img src="/brand/okaz-logo-card.webp" alt="" className="absolute" style={{ top: u(338), left: u(426), width: u(200), height: u(259) }} />

      {/* الرقم التسلسلي */}
      <div className="absolute flex overflow-hidden" style={{ top: u(643), left: u(355), width: u(340), height: u(58), border: `${u(2)} solid #222`, borderRadius: u(24) }}>
        <span className="flex items-center justify-center font-serif font-bold whitespace-nowrap" style={{ width: u(172), fontSize: u(25) }}>
          الرقم التسلسلي
        </span>
        <span
          dir="ltr"
          className="flex flex-1 items-center justify-center font-display font-bold tabular-nums"
          style={{ borderInlineStart: `${u(2)} solid #222`, borderRadius: u(22), fontSize: u(32), color: BROWN }}
        >
          {member.id}
        </span>
      </div>

      {/* البيانات */}
      <dl className="absolute" style={{ top: u(772), right: u(138), left: u(122) }}>
        {rows.map(([label, value, ltr]) => (
          <div key={label} className="flex items-end" style={{ height: u(104) }}>
            <dt className="shrink-0 font-serif font-bold" style={{ fontSize: u(42), lineHeight: u(70) }}>
              {label}
              <span style={{ marginInline: u(12) }}>:</span>
            </dt>
            <dd
              className="relative min-w-0 flex-1 truncate text-center font-sans font-semibold"
              style={{ fontSize: u(36), lineHeight: u(60), paddingBottom: u(4), color: "#2a1408" }}
            >
              <span dir={ltr ? "ltr" : undefined} className={ltr ? "tabular-nums" : undefined}>
                {value}
              </span>
              <span aria-hidden className="absolute inset-x-0" style={{ bottom: u(2), borderBottom: `${u(5)} dotted #222` }} />
            </dd>
          </div>
        ))}
      </dl>

      {/* الموسم */}
      <p dir="ltr" className="absolute inset-x-0 text-center font-display font-bold" style={{ top: u(1250), fontSize: u(32) }}>
        {club.season.replace("–", "-")}
      </p>

      {/* التواصل */}
      <div className="absolute font-display font-bold whitespace-nowrap text-white" style={{ top: u(1388), right: u(34), fontSize: u(32), lineHeight: u(50) }}>
        <p style={{ paddingInlineStart: u(60) }}>
          للتواصل والاستفسار:{" "}
          <span dir="ltr" className="font-sans tabular-nums" style={{ fontSize: u(32), letterSpacing: u(-0.5) }}>
            {cardContacts.first.join(" - ")}
          </span>
        </p>
        <p className="flex items-center" style={{ gap: u(14) }}>
          <Circle size={42}>
            <WhatsGlyph />
          </Circle>
          <span dir="ltr" className="font-sans tabular-nums" style={{ fontSize: u(32), letterSpacing: u(-0.5) }}>
            {cardContacts.second.join(" - ")}
          </span>
        </p>
      </div>

      {/* رمز التحقق: لا يُحسب إلا بسرّ الخادم، ويفتح صفحة تعرض الاسم الحقيقي وحالة العضوية */}
      {member.code && <VerifyBlock id={member.id} code={member.code} />}

      {verified && <VerifiedStamp animate={stampMotion} />}

      <div className="absolute text-center font-display font-bold text-white" style={{ top: u(1392), left: u(52), width: u(190), fontSize: u(31) }}>
        <p style={{ lineHeight: u(48) }}>نادي عكاظ</p>
        <div className="flex justify-between" style={{ marginTop: u(8), paddingInline: u(4) }} dir="ltr">
          <Circle size={38}>
            <WhatsGlyph />
          </Circle>
          <Circle size={38} color="#1877f2">
            <path d="M13.5 21v-7.5h2.5l.4-3h-2.9V8.6c0-.9.3-1.5 1.5-1.5h1.5V4.4c-.3 0-1.2-.1-2.2-.1-2.2 0-3.7 1.3-3.7 3.8v2.4H8v3h2.6V21" fill="currentColor" />
          </Circle>
          <Circle size={38} color="#111">
            <path d="M16.6 5.8A4.3 4.3 0 0 1 15.5 3h-3.1v12.4a2.6 2.6 0 1 1-1.8-2.5V9.7a5.7 5.7 0 1 0 4.9 5.7V9.1a7.3 7.3 0 0 0 4.3 1.4V7.4a4.3 4.3 0 0 1-3.2-1.6" fill="currentColor" />
          </Circle>
        </div>
      </div>
    </div>
  );
});

function VerifyBlock({ id, code }: { id: string; code: string }) {
  return (
    <div className="absolute flex flex-col items-center" style={{ top: u(352), right: u(104), width: u(232) }}>
      <div className="bg-white" style={{ padding: u(10), borderRadius: u(18), border: `${u(3)} solid ${BROWN}` }}>
        <QrCode value={verifyUrl(id, code)} color="#1a0c04" className="block" style={{ width: u(176), height: u(176) }} />
      </div>
      <p className="font-serif font-bold whitespace-nowrap" style={{ marginTop: u(8), fontSize: u(21), lineHeight: u(30), color: BROWN }}>
        رمز التحقق
      </p>
      <p dir="ltr" className="font-mono font-bold whitespace-nowrap tabular-nums" style={{ fontSize: u(27), lineHeight: u(34), letterSpacing: u(2) }}>
        {code.slice(0, 4)}-{code.slice(4)}
      </p>
    </div>
  );
}

const STAMP = "#1d6b3f";

/** ختم دائري بالحبر الأخضر، مائل قليلًا كأنه خُتم باليد */
function VerifiedStamp({ animate }: { animate: boolean }) {
  return (
    <div
      aria-hidden
      className={`absolute grid place-items-center rounded-full text-center ${animate ? "animate-stamp" : ""}`}
      style={{
        top: u(372),
        left: u(96),
        width: u(280),
        height: u(280),
        color: STAMP,
        rotate: "-14deg",
        border: `${u(7)} solid ${STAMP}`,
        boxShadow: `inset 0 0 0 ${u(7)} ${PAPER}, inset 0 0 0 ${u(10)} ${STAMP}`,
        mixBlendMode: "multiply",
        opacity: 0.9,
      }}
    >
      <div className="flex flex-col items-center whitespace-nowrap">
        <span className="font-display font-bold" style={{ fontSize: u(24), lineHeight: u(34) }}>
          نادي عكاظ
        </span>
        <span className="font-display font-black" style={{ fontSize: u(46), lineHeight: u(62), paddingInline: u(10), borderBlock: `${u(3)} solid ${STAMP}` }}>
          عضو مؤكَّد
        </span>
        <span dir="ltr" className="flex items-center font-display font-bold tabular-nums" style={{ fontSize: u(23), lineHeight: u(36), gap: u(6) }}>
          <svg viewBox="0 0 24 24" style={{ width: u(24), height: u(24) }} fill="none" stroke="currentColor" strokeWidth={3.4} strokeLinecap="round" strokeLinejoin="round">
            <path d="M4.5 12.5l5 5 10-11" />
          </svg>
          {club.season.replace(" – ", "-")}
        </span>
      </div>
    </div>
  );
}

function Circle({ size, color = "#1f9d55", children }: { size: number; color?: string; children: React.ReactNode }) {
  return (
    <span className="grid shrink-0 place-items-center rounded-full bg-white" style={{ width: u(size), height: u(size), color, boxShadow: `0 0 0 ${u(3)} #2fa35a inset` }}>
      <svg viewBox="0 0 24 24" style={{ width: "62%", height: "62%" }}>
        {children}
      </svg>
    </span>
  );
}

function WhatsGlyph() {
  return (
    <path
      fill="currentColor"
      d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm5.3 14.1c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .1-3.3-.8-2.8-1.1-4.6-4-4.7-4.2-.1-.2-1.1-1.5-1.1-2.9s.7-2 1-2.3c.2-.3.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.8 2c.1.2.1.3 0 .5l-.3.5-.4.4c-.1.1-.3.3-.1.6.2.3.7 1.2 1.6 2 1.1 1 2 1.3 2.3 1.4.3.1.4.1.6-.1l.8-1c.2-.3.4-.2.6-.1l2 .9c.3.1.5.2.5.3.1.1.1.7-.1 1.3Z"
    />
  );
}
