/** محتوى النادي في مكان واحد. لإضافة صفحة: سطر في `navigation` + مجلد في src/app/(site). */

export const club = {
  name: "نادي عكاظ الثقافي",
  shortName: "عكاظ",
  faculty: "كلية الآداب والعلوم الإنسانية",
  motto: "نحو فضاء جامعي ينبض بالثقافة",
  tagline: "بانتسابكم تزدهر الثقافة وتتحقق أهداف النادي",
  season: "2026 – 2027",
  description:
    "نادٍ طلابي ثقافي في كلية الآداب والعلوم الإنسانية، يجمع الطلبة حول الأدب والفكر والإبداع، ويصنع لهم مساحة للكتابة والإلقاء والحوار والعمل المشترك.",
} as const;

export type NavItem = { href: string; label: string };

export const navigation: NavItem[] = [
  { href: "/", label: "الرئيسية" },
  { href: "/#announcements", label: "الإعلانات" },
  { href: "/leaders", label: "القادة" },
];

/** أرقام فريق الانتساب (واتساب) — بصيغة دولية بدون "+" */
export const contacts = [
  { label: "41959125", wa: "22241959125" },
  { label: "44745281", wa: "22244745281" },
  { label: "41001438", wa: "22241001438" },
] as const;

export const departments = [
  "الدراسات العربية",
  "الدراسات الإسلامية",
  "التاريخ",
  "الجغرافيا",
  "اللغات الحية",
  "الفلسفة وعلم الاجتماع",
  "تخصص آخر",
] as const;

export const levels = ["السنة الأولى (L1)", "السنة الثانية (L2)", "السنة الثالثة (L3)", "الماستر"] as const;

export const committees = [
  {
    name: "اللجنة الثقافية والأدبية",
    summary: "الأمسيات الشعرية، الندوات الفكرية، والمسابقات الأدبية.",
    icon: "feather",
  },
  {
    name: "اللجنة الإعلامية والتصميم",
    summary: "التغطية والتصوير، صناعة المحتوى، والهوية البصرية للنادي.",
    icon: "camera",
  },
  {
    name: "لجنة العلاقات والتواصل",
    summary: "الشراكات مع الأندية والمؤسسات، واستقبال الضيوف والمتحدثين.",
    icon: "handshake",
  },
  {
    name: "اللجنة التنظيمية والأنشطة",
    summary: "تخطيط الفعاليات وإدارتها ميدانيًا من الفكرة حتى الختام.",
    icon: "calendar",
  },
  {
    name: "عضو عام",
    summary: "حضور ومشاركة في كل الأنشطة دون الالتزام بلجنة محددة.",
    icon: "users",
  },
] as const;


export function whatsappLink(number: string, text?: string) {
  return `https://wa.me/${number}${text ? `?text=${encodeURIComponent(text)}` : ""}`;
}
