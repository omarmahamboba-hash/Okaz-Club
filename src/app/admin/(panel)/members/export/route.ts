import { isAdmin } from "@/lib/auth";
import { listMembers } from "@/lib/registrations";
import { STATUS_LABEL } from "@/lib/member-status";

export const dynamic = "force-dynamic";

// يمنع حقن الصيغ في Excel (=, +, -, @)
const cell = (v: string) => `"${(/^[=+\-@]/.test(v) ? `'${v}` : v).replace(/"/g, '""')}"`;

export async function GET() {
  if (!(await isAdmin())) return new Response("Unauthorized", { status: 401 });

  const members = await listMembers();
  const header = ["رقم الانتساب", "الاسم", "التخصص", "المستوى", "الهاتف", "اللجنة", "المهارات", "الحالة", "تاريخ التسجيل", "راجعه"];
  const rows = members.map((m) =>
    [m.id, m.fullName, m.department, m.level, m.phone, m.committee, m.skills ?? "", STATUS_LABEL[m.status], m.createdAt.slice(0, 10), m.reviewedBy ?? ""]
      .map(cell)
      .join(","),
  );
  const csv = "﻿" + [header.map(cell).join(","), ...rows].join("\r\n");
  const date = new Date().toISOString().slice(0, 10);

  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="okaz-members-${date}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
