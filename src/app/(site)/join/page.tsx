import type { Metadata } from "next";
import { sharePreview } from "@/lib/seo";
import { Suspense } from "react";
import { club, contacts, membershipFee, whatsappLink } from "@/content/site";
import { PageHero } from "@/components/section";
import { WhatsAppIcon } from "@/components/brand";
import { JoinForm } from "./join-form";
import { FeeBox } from "./fee-box";

export const metadata: Metadata = {
  title: "الانتساب",
  description: `انضم إلى ${club.name} واحصل على بطاقة انتسابك الرقمية فورًا.`,
  ...sharePreview({
    path: "/join",
    title: `الانتساب إلى ${club.name}`,
    description: `سجّل في دقيقة واحصل على بطاقتك الرقمية فورًا · الرسوم ${membershipFee.amount} أوقيات.`,
  }),
};

const steps = ["املأ الاستمارة واحصل على بطاقتك", `ادفع الرسوم: ${membershipFee.amount} أوقيات`, "استلم البطاقة الورقية في الكلية"];

export default function JoinPage() {
  return (
    <>
      <PageHero eyebrow={`الحملة الكبرى للانتساب · ${club.season}`} title="انضم إلى عكاظ" />

      <section className="py-12 sm:py-16">
        <div className="container-site grid items-start gap-10 lg:grid-cols-[1.6fr_1fr] lg:gap-14">
          <Suspense>
            <JoinForm />
          </Suspense>

          <aside className="space-y-6 lg:sticky lg:top-28">
            <ol className="rounded-3xl border border-brand/10 p-6">
              {steps.map((s, i) => (
                <li key={s} className="flex items-center gap-4 py-2.5">
                  <span className="grid size-8 shrink-0 place-items-center rounded-full bg-sand font-display text-sm font-bold text-brand">{i + 1}</span>
                  <span className="text-sm font-medium text-ink/80">{s}</span>
                </li>
              ))}
            </ol>

            <FeeBox />

            <div className="rounded-3xl bg-parchment p-6">
              <p className="mb-3 text-sm font-semibold text-ink/70">سؤال؟ راسلنا</p>
              <ul className="space-y-2">
                {contacts.map((c) => (
                  <li key={c.wa}>
                    <a
                      href={whatsappLink(c.wa)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-between rounded-2xl bg-paper px-4 py-3 text-sm transition hover:ring-1 hover:ring-brand/20 active:scale-[0.99]"
                    >
                      <span dir="ltr" className="font-semibold tabular-nums text-ink">
                        {c.label}
                      </span>
                      <WhatsAppIcon className="size-5 text-[#1f8f4e]" />
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </aside>
        </div>
      </section>
    </>
  );
}
