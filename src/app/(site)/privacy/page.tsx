import type { Metadata } from "next";
import Link from "next/link";
import { club, feeText } from "@/content/site";
import { sharePreview } from "@/lib/seo";
import { PageHero } from "@/components/section";
import { ContactList } from "@/components/contact-list";

export const metadata: Metadata = {
  title: "الخصوصية وشروط الانتساب",
  description: `كيف يتعامل ${club.name} مع بيانات المنتسبين، وشروط الانتساب.`,
  ...sharePreview({ path: "/privacy", title: "الخصوصية وشروط الانتساب", description: `كيف نحمي بياناتك، وما يلزم لعضوية ${club.name}.` }),
};

const privacy = [
  {
    title: "ما الذي نجمعه؟",
    items: ["الاسم الكامل، التخصص، والمستوى الدراسي.", "رقم واتساب للتواصل معك بخصوص البطاقة والأنشطة.", "اللجنة التي اخترتها، ومواهبك إن ذكرتها."],
  },
  {
    title: "لماذا نجمعه؟",
    items: ["لإصدار بطاقة انتسابك ورقمك التسلسلي.", "لتأكيد الدفع وتسليمك البطاقة الورقية.", "لإبلاغك بالأنشطة وتوزيع المنتسبين على اللجان."],
  },
  {
    title: "من يطّلع عليه؟",
    items: [
      "قادة النادي فقط، عبر لوحة محمية بحسابات خاصة يُنشئها رئيس النادي.",
      "لا نبيع بياناتك ولا نشاركها مع أي جهة خارج النادي.",
      "البيانات محفوظة في قاعدة بيانات مؤمَّنة، والاتصال بالموقع مشفّر.",
    ],
  },
  {
    title: "حقوقك",
    items: ["أن تطلب الاطلاع على بياناتك أو تصحيحها في أي وقت.", "أن تطلب حذفها نهائيًا، فتسقط معها العضوية.", "يكفي أن تراسل فريق الانتساب بالرقم الذي سجّلت به."],
  },
];

const terms = [
  "الانتساب مفتوح لطلبة كلية الآداب والعلوم الإنسانية بجامعة نواكشوط من كل التخصصات والمستويات.",
  `رسوم الانتساب ${feeText} تُدفع مرة واحدة، وتغطي الموسم الجامعي الحالي.`,
  "لا تكتمل العضوية ولا تُسلَّم البطاقة الورقية إلا بعد تأكيد الدفع.",
  "البطاقة شخصية برقم تسلسلي فريد، ولا يجوز إعارتها.",
  "يلتزم المنتسب بأهداف النادي واحترام أعضائه وأنشطته وقيم الحوار.",
  "يحق للمكتب التنفيذي تعليق عضوية من يسيء إلى النادي أو أعضائه.",
  "يمكن طلب تغيير اللجنة أو تصحيح البيانات بمراسلة فريق الانتساب.",
];

export default function PrivacyPage() {
  return (
    <>
      <PageHero eyebrow={club.name} title="الخصوصية وشروط الانتساب" />

      <article className="container-site max-w-3xl space-y-14 py-12 sm:py-16">
        <section aria-labelledby="privacy-title">
          <h2 id="privacy-title" className="font-display text-2xl font-bold text-ink">
            سياسة الخصوصية
          </h2>
          <p className="mt-3 leading-8 text-ink/65">نجمع أقل قدر ممكن من البيانات، ولغرض واحد: تنظيم عضويتك في النادي.</p>
          <div className="mt-8 grid gap-6 sm:grid-cols-2">
            {privacy.map((b) => (
              <div key={b.title} className="rounded-3xl bg-parchment p-5 sm:p-6">
                <h3 className="font-display font-bold text-ink">{b.title}</h3>
                <ul className="mt-3 space-y-2 text-sm leading-7 text-ink/70">
                  {b.items.map((i) => (
                    <li key={i} className="flex gap-2">
                      <span className="mt-3 size-1.5 shrink-0 rounded-full bg-clay" />
                      {i}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>

        <section aria-labelledby="terms-title">
          <h2 id="terms-title" className="font-display text-2xl font-bold text-ink">
            شروط الانتساب
          </h2>
          <ol className="mt-6 space-y-4">
            {terms.map((t, i) => (
              <li key={t} className="flex gap-4">
                <span className="grid size-8 shrink-0 place-items-center rounded-full bg-sand font-display text-sm font-bold text-brand">{i + 1}</span>
                <p className="pt-1 leading-7 text-ink/75">{t}</p>
              </li>
            ))}
          </ol>
        </section>

        <section aria-labelledby="contact-title" className="rounded-3xl border border-brand/10 p-5 sm:p-6">
          <h2 id="contact-title" className="font-display font-bold text-ink">
            لأي طلب يخص بياناتك
          </h2>
          <p className="mt-1 mb-4 text-sm text-ink/55">راسل فريق الانتساب، وسنرد عليك في أقرب وقت.</p>
          <ContactList />
        </section>

        <p className="text-center text-sm text-ink/50">
          <Link href="/join" className="font-semibold text-brand hover:underline">
            العودة إلى الانتساب
          </Link>
        </p>
      </article>
    </>
  );
}
