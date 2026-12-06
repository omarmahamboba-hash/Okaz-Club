/** محتوى النادي في مكان واحد. لإضافة صفحة: سطر في `navigation` + مجلد في src/app/(site). */

export const club = {
  name: "نادي عكاظ الثقافي",
  shortName: "عكاظ",
  faculty: "كلية الآداب والعلوم الإنسانية",
  motto: "نحو فضاء جامعي ينبض بالثقافة",
  tagline: "بانتسابكم تزدهر الثقافة وتتحقق أهداف النادي",
  season: "2026 – 2027",
  university: "جامعة نواكشوط",
  description:
    "مبادرة شبابية أطلقها طلبة الدراسات العربية في كلية الآداب والعلوم الإنسانية بجامعة نواكشوط: منبر طلابي يبثّ الثقافة والوعي، مفتوح لكل التخصصات.",
} as const;

export type NavItem = { href: string; label: string };

export const navigation: NavItem[] = [
  { href: "/", label: "الرئيسية" },
  { href: "/#announcements", label: "الإعلانات" },
  { href: "/leaders", label: "القادة" },
];

/** أرقام فريق الانتساب (واتساب) — بصيغة دولية بدون "+" */
/** تعريف النادي */
export const about = {
  lead: "فكرة شبابية انطلقت من طلبة الدراسات العربية في كلية الآداب والعلوم الإنسانية بجامعة نواكشوط، لتكون منبرًا طلابيًا يبثّ الثقافة والوعي في الساحة الجامعية، ويفتح أبوابه لكل التخصصات، جامعًا بين أصالة الكلمة وروح الإبداع والعمل المشترك.",
  goals: [
    { title: "نشر الثقافة والوعي", text: "ندوات ومبادرات تُحيي الساحة الجامعية.", icon: "lamp" },
    { title: "احتضان المواهب", text: "في الأدب والفكر والخطابة والإبداع.", icon: "sparkles" },
    { title: "الحوار والتكامل", text: "جسور بين الطلبة لعمل جماعي منظّم.", icon: "users" },
    { title: "الأصالة والمعاصرة", text: "موروثنا الأدبي بلغة جيلنا.", icon: "scroll" },
  ],
} as const;

/** رسوم الانتساب وطرق الدفع */
export const membershipFee = {
  amount: 10,
  currency: "MRU",
  methods: [
    { name: "بنكيلي", number: "49201879" },
    { name: "مصرفي", number: "27594979" },
  ],
} as const;

/** أرقام بطاقة الانتساب (كما في التصميم الرسمي) */
export const cardContacts = {
  first: ["46581143", "48509939"],
  second: ["43607255", "44745281", "48509936", "41001438"],
} as const;

/** مطوّر الموقع */
export const developer = { name: "Oumar Maham Boba", wa: "22236861877", phone: "36861877" } as const;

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
