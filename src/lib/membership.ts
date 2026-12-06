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
    .min(5, "اكتب الاسم الكامل (الاسم واللقب)")
    .max(80, "الاسم طويل جدًا")
    .regex(/^[\p{L}\s'.\-]+$/u, "الاسم يجب أن يحتوي على حروف فقط"),
  department: z.enum(departments, { error: "اختر تخصصك" }),
  level: z.enum(levels, { error: "اختر مستواك الدراسي" }),
  phone: z
    .string()
    .transform(normalizePhone)
    .pipe(z.string().regex(/^[234]\d{7}$/, "رقم غير صالح — 8 أرقام يبدأ بـ 2 أو 3 أو 4")),
  committee: z.string().refine((v) => committeeNames.includes(v), "اختر لجنة"),
  departmentOther: z
    .string()
    .trim()
    .max(60, "اسم التخصص طويل جدًا")
    .regex(/^[\p{L}\s'.\-()]*$/u,"اكتب اسم التخصص بالحروف")
    .optional()
    .default(""),
  skills: z.string().trim().max(300, "300 حرف كحد أقصى").optional().default(""),
});

/** الاستمارة كاملة: «تخصص آخر» يتطلب كتابة الاسم، ويُحفظ الاسم المكتوب نفسه */
export const membershipSchema = membershipFields
  .superRefine((v, ctx) => {
    if (v.department === OTHER_DEPARTMENT && v.departmentOther.length < 3) {
      ctx.addIssue({ code: "custom", path: ["departmentOther"], message: "اكتب اسم تخصصك" });
    }
  })
  .transform(({ departmentOther, ...v }) => ({
    ...v,
    department: v.department === OTHER_DEPARTMENT ? departmentOther : (v.department as string),
  }));

export type MembershipInput = z.infer<typeof membershipSchema>;
export type FieldErrors = Partial<Record<keyof z.input<typeof membershipFields>, string>>;

export type Member = MembershipInput & { id: string; createdAt: string };

export type JoinState =
  | { status: "idle" }
  | { status: "error"; message: string; fieldErrors?: FieldErrors; values?: Record<string, string> }
  | { status: "success"; member: Member & { token: string } };
