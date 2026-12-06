import { club } from "@/content/site";
import { quote, type Dict, type Locale } from "@/i18n";
import { Mark } from "./brand";

const KEY = "okaz:intro";

/*
 * يقرّر قبل أول رسم: الزائر العائد أو من يفضّل تقليل الحركة لا يرى شيئًا،
 * والزائر الجديد للصفحة الرئيسية يرى الافتتاحية مرة واحدة فقط. اللمس يتخطّاها.
 * الطبقة مخفية افتراضيًا، فلا تظهر أبدًا إن لم يعمل هذا السطر.
 */
const boot = `(function(){var e=document.getElementById("okaz-intro");if(!e||location.pathname!=="/"&&location.pathname!=="/fr")return;try{if(localStorage.getItem("${KEY}")||matchMedia("(prefers-reduced-motion: reduce)").matches)return;localStorage.setItem("${KEY}","1")}catch(_){return}e.classList.add("is-on");var t,d=function(){clearTimeout(t);e.classList.remove("is-on","is-out")};e.addEventListener("click",function(){e.classList.add("is-out");t=setTimeout(d,320)},{once:true});setTimeout(d,3000)})();`;

/** افتتاحية الزيارة الأولى: «نادي عكاظ الثقافي» يُكتب بالحبر وريشة ذهبية تتقدّم معه */
/** الاسم يُكتب بخطه العربي في اللغتين: هو توقيع النادي */
export function QuillIntro({ t, lang }: { t: Dict; lang: Locale }) {
  return (
    <>
      <div id="okaz-intro" className="okaz-intro" aria-hidden suppressHydrationWarning>
        <div className="flex flex-col items-center px-5 text-center">
          <Mark className="okaz-intro__mark mb-5 h-14 w-auto sm:h-16" />

          <div lang="ar" dir="rtl" className="okaz-intro__word font-display text-[clamp(2.1rem,9.5vw,4.6rem)] leading-[1.5] font-black">
            <span className="okaz-intro__outline">{club.name}</span>
            <span className="okaz-intro__ink">{club.name}</span>
            <span className="okaz-intro__track">
              <Quill />
            </span>
          </div>

          <svg viewBox="0 0 300 30" className="okaz-intro__flourish -mt-1 w-[min(70%,22rem)] text-gold" fill="none">
            <path d="M296 10 C 250 28, 190 2, 132 15 S 40 26, 4 9" pathLength={1} stroke="currentColor" strokeWidth={3} strokeLinecap="round" />
          </svg>

          <p className="okaz-intro__motto mt-4 text-base font-semibold text-umber sm:text-xl">{quote(lang, t.club.motto)}</p>
        </div>
        <p className="okaz-intro__skip absolute inset-x-0 bottom-[calc(1.75rem+env(safe-area-inset-bottom))] text-center text-xs font-semibold text-ink/35">
          {t.intro.skip}
        </p>
      </div>
      <script dangerouslySetInnerHTML={{ __html: boot }} />
    </>
  );
}

/** ريشة الكتابة: سنّها في الزاوية السفلية اليسرى، عند طرف الحبر */
function Quill() {
  return (
    <svg viewBox="0 0 64 64" className="okaz-intro__pen" fill="none">
      <path d="M8 56 C 18 38, 32 20, 60 4 C 54 22, 42 38, 16 51 Z" fill="#efba3e" />
      <path d="M8 56 C 18 38, 32 20, 60 4 C 54 22, 42 38, 16 51 Z" stroke="#9f5e11" strokeWidth={1.4} strokeLinejoin="round" />
      <path d="M8 56 L 50 14" stroke="#6a2d07" strokeWidth={1.6} strokeLinecap="round" />
      <path d="M22 41 l -6 -2 M28 34 l -7 -3 M34 27 l -7 -3 M40 21 l 6 3 M33 30 l 7 3 M26 37 l 6 4" stroke="#9f5e11" strokeWidth={1} strokeLinecap="round" opacity={0.7} />
      <path d="M3 61 L 9.5 54.5" stroke="#1e0e06" strokeWidth={3.2} strokeLinecap="round" />
    </svg>
  );
}
