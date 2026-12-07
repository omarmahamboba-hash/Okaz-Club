import { z } from "zod";
import { committees, departments, levels } from "@/content/site";

const committeeNames = committees.map((c) => c.name) as string[];

/** أرقام موريتانيا: 8 أرقام تبدأ بـ 2 أو 3 أو 4 (نقبل المسافات و +222 اختياريًا) */
export function normalizePhone(raw: string) {
  return raw
    .replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)))
    .replace(/[\s\-().]/g, "")
    .replace(/^(\+|00)?222(?=\d{8}$)/, "");
}

/** القيمة التي تُظهر حقل «اكتب تخصصك» */
export const OTHER_DEPARTMENT = "تخصص آخر";

/** الحقول منفردة (للتحقق الفوري في المتصفح حقلًا بحقل) */
export const membershipFields = z.object({
  fullName: z
    .string()
    .trim()
    .min(5, "name_short")
    .max(80, "name_long")
    .regex(/^[\p{L}\s'.\-]+$/u, "name_letters"),
  department: z.enum(departments, { error: "department" }),
  level: z.enum(levels, { error: "level" }),
  phone: z
    .string()
    .transform(normalizePhone)
    .pipe(z.string().regex(/^[234]\d{7}$/, "phone")),
  committee: z.string().refine((v) => committeeNames.includes(v), "committee"),
  departmentOther: z
    .string()
    .trim()
    .max(60, "other_long")
    .regex(/^[\p{L}\s'.\-()]*$/u,"other_letters")
    .optional()
    .default(""),
  skills: z.string().trim().max(300, "skills_long").optional().default(""),
});

/** الاستمارة كاملة: «تخصص آخر» يتطلب كتابة الاسم، ويُحفظ الاسم المكتوب نفسه */
export const membershipSchema = membershipFields
  .superRefine((v, ctx) => {
    if (v.department === OTHER_DEPARTMENT && v.departmentOther.length < 3) {
      ctx.addIssue({ code: "custom", path: ["departmentOther"], message: "other_required" });
    }
  })
  .transform(({ departmentOther, ...v }) => ({
    ...v,
    department: v.department === OTHER_DEPARTMENT ? departmentOther : (v.department as string),
  }));

export type MembershipInput = z.infer<typeof membershipSchema>;
export type FieldErrors = Partial<Record<keyof z.input<typeof membershipFields>, string>>;

export type Member = MembershipInput & {
  id: string;
  createdAt: string;
  /** رمز التحقق المطبوع على البطاقة (يأتي من الخادم) */
  code?: string;
  /** مفتاح المتابعة السري: موجود فقط على الجهاز الذي سجّل منه */
  token?: string;
  /** حالة العضوية كما عُرفت عند استرجاع البطاقة من جهاز آخر */
  memberStatus?: "pending" | "review" | "approved" | "card_delivered";
};

export type JoinState =
  | { status: "idle" }
  | { status: "error"; message: string; fieldErrors?: FieldErrors; values?: Record<string, string> }
  | { status: "success"; member: Member & { token: string; code: string } }
  /** الرقم مسجّل والاسم مطابق: نعرض بطاقته بدل تسجيل ثانٍ */
  | { status: "existing"; member: Member & { code: string } };
