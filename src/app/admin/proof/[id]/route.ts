import { getAdmin } from "@/lib/auth";
import { downloadProof } from "@/lib/registrations";

/** صورة إثبات الدفع: للقادة فقط، ولا تُخزَّن في أي ذاكرة وسيطة */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await getAdmin())) return new Response("Unauthorized", { status: 401 });
  const { id } = await params;
  if (!/^\d{4,}$/.test(id)) return new Response("Not found", { status: 404 });
  const blob = await downloadProof(id);
  if (!blob) return new Response("Not found", { status: 404 });
  return new Response(blob, {
    headers: {
      "Content-Type": blob.type || "image/jpeg",
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
