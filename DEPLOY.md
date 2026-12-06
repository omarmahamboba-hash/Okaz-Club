# نشر موقع نادي عكاظ الثقافي

البنية: **Next.js 16** على **Vercel** (منطقة باريس `cdg1`، الأقرب إلى نواكشوط) + **Supabase** (قاعدة البيانات).

## 1. Supabase
1. أنشئ مشروعًا في [supabase.com](https://supabase.com). اختر المنطقة **West EU (Paris)**.
2. **SQL Editor** ← الصق محتوى [`supabase/schema.sql`](supabase/schema.sql) ← **Run**.
   الملف آمن لإعادة التشغيل. ينشئ الجداول (المنتسبون، الإعلانات، حدّ المحاولات) ويغلق الوصول العام.
3. **Project Settings ← API Keys**: انسخ:
   - **Project URL** ← `SUPABASE_URL`
   - **publishable key** ← `SUPABASE_PUBLISHABLE_KEY`
   - **secret key** (أو `service_role` في المشاريع القديمة) ← `SUPABASE_SERVICE_ROLE_KEY`
4. **Authentication ← Sign In / Providers**: أوقف **Allow new users to sign up** (الحسابات يُنشئها الرئيس فقط).

### حسابات القادة
- حسابات خاصة بالنادي: بريد + كلمة مرور. لا تسجيل ذاتي، ولا Google، ولا روابط بريد.
- **أول مرة فقط**: يعيّن الرئيس كلمة مروره من جهاز فيه `.env.local`:

```powershell
npm run set-password -- othman4360@gmail.com
```

- بعدها يدخل الرئيس `/admin` ← **الفريق** ← يُنشئ حساب كل قائد. النظام يولّد كلمة مرور قوية تظهر مرة واحدة ليرسلها للقائد.
- القائد يغيّر كلمة مروره من **حسابي**. إن نسيها: الرئيس يضغط مفتاح «كلمة مرور جديدة» بجانب اسمه.
- إن نسي الرئيس كلمة مروره: يعيد تشغيل الأمر أعلاه.

## 2. GitHub
ارفع المجلد إلى مستودع **خاص**. الملفات `.env*` و`.data/` مستبعدة تلقائيًا (`.gitignore`).

## 3. Vercel
1. **Add New ← Project** ← اختر المستودع. سيكتشف Next.js تلقائيًا.
2. **Environment Variables** (Production):

| المتغير | القيمة |
|---|---|
| `NEXT_PUBLIC_SITE_URL` | رابط الموقع النهائي، مثل `https://okaz.vercel.app` |
| `SUPABASE_URL` | من الخطوة 1 |
| `SUPABASE_PUBLISHABLE_KEY` | من الخطوة 1 |
| `SUPABASE_SERVICE_ROLE_KEY` | من الخطوة 1 |

3. **Deploy**.

## 4. بعد النشر
- الرئيس يدخل `/admin` ثم يُنشئ حسابات القادة من **الفريق**.
- جرّب التسجيل من `/join` بهاتفك.
- لإخراج قائد: احذف حسابه من **الفريق**؛ يفقد الوصول فورًا.

## الأمان باختصار
- كل البيانات تُتحقق منها في الخادم (zod)، وقيود إضافية داخل قاعدة البيانات.
- RLS مفعّل وصلاحيات `anon`/`authenticated` مسحوبة: لا وصول مباشر للجداول من الإنترنت.
- حدّ للمحاولات في قاعدة البيانات: 5 تسجيلات لكل عنوان كل 10 دقائق، و5 محاولات دخول كل 15 دقيقة.
- جلسة القادة: Supabase Auth في كعكات `httpOnly`. كل صفحة وإجراء يتحقق من الجلسة لدى Supabase ومن ربط الحساب بجدول `admins`. التسجيل الذاتي مغلق، والدخول محدود بـ 6 محاولات كل 15 دقيقة.
- ترويسات CSP وHSTS وX-Frame-Options، وتصدير Excel محمي من حقن الصيغ.
- لوحة القادة و`/api` مستبعدة من محركات البحث.

## صيانة المحتوى
- القادة: [`src/content/leaders.ts`](src/content/leaders.ts) + الصور في `public/leaders/`.
- التعريف، الرسوم وأرقام الدفع، التخصصات واللجان، أرقام التواصل وأرقام البطاقة: [`src/content/site.ts`](src/content/site.ts).
- بطاقة الانتساب: [`src/app/(site)/join/member-card.tsx`](src/app/(site)/join/member-card.tsx). الرقم التسلسلي (0001…) تولّده قاعدة البيانات.
- الشعار وصورة المشاركة: `npm run build:logo`.
