/**
 * تعيين كلمة مرور لحساب في جدول admins (للرئيس أول مرة، أو عند نسيانها).
 *   npm run set-password -- othman4360@gmail.com
 * تُكتب كلمة المرور مخفية ولا تُحفظ في أي ملف.
 */
import { createClient } from "@supabase/supabase-js";
import readline from "node:readline";

const email = (process.argv[2] ?? "").trim().toLowerCase();
const { SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY } = process.env;
if (!email || !SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
  console.error("الاستعمال: npm run set-password -- <email>   (يقرأ SUPABASE_URL و SUPABASE_SERVICE_ROLE_KEY من .env.local)");
  process.exit(1);
}

function askHidden(question) {
  return new Promise((resolve) => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });
    rl._writeToOutput = (s) => rl.output.write(s.startsWith(question) ? s : "");
    rl.question(question, (answer) => {
      rl.close();
      process.stdout.write("\n");
      resolve(answer);
    });
  });
}

const sb = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });

const { data: admin, error: findError } = await sb.from("admins").select("email, role, user_id").eq("email", email).maybeSingle();
if (findError || !admin) {
  console.error("هذا البريد ليس في جدول admins.");
  process.exit(1);
}

const password = await askHidden("كلمة المرور الجديدة (10 أحرف فأكثر): ");
if (password.length < 10) {
  console.error("كلمة المرور قصيرة.");
  process.exit(1);
}
if ((await askHidden("أعد كتابتها: ")) !== password) {
  console.error("غير متطابقتين.");
  process.exit(1);
}

let userId = admin.user_id;
if (userId) {
  const { error } = await sb.auth.admin.updateUserById(userId, { password });
  if (error) throw error;
} else {
  const { data, error } = await sb.auth.admin.createUser({ email, password, email_confirm: true });
  if (error) throw error;
  userId = data.user.id;
  await sb.from("admins").update({ user_id: userId }).eq("email", email);
}

console.log(`تم. ${email} (${admin.role}) يستطيع الدخول الآن من /admin`);
