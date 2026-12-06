# نشر موقع نادي عكاظ الثقافي

البنية: **Next.js 16** على **Vercel** (منطقة باريس `cdg1`، الأقرب إلى نواكشوط) + **Supabase** (قاعدة البيانات).

## 1. Supabase
1. أنشئ مشروعًا في [supabase.com](https://supabase.com). اختر المنطقة **West EU (Paris)**.
2. **SQL Editor** ← الصق محتوى [`supabase/schema.sql`](supabase/schema.sql) ← **Run**.
   الملف آمن لإعادة التشغيل. ينشئ الجداول (المنتسبون، الإعلانات، حدّ المحاولات) ويغلق الوصول العام.
3. **Project Settings ← API Keys**: انسخ:
   - **Project URL** ← `SUPABASE_URL`
   - **secret key** (أو `service_role` في المشاريع القديمة) ← `SUPABASE_SERVICE_ROLE_KEY`

> المفتاح السري يبقى على الخادم فقط، ولا يصل إلى المتصفح أبدًا (`server-only`).
> لا تضعه في أي متغير يبدأ بـ `NEXT_PUBLIC_`.

## 2. GitHub
ارفع المجلد إلى مستودع **خاص**. الملفات `.env*` و`.data/` مستبعدة تلقائيًا (`.gitignore`).

## 3. Vercel
1. **Add New ← Project** ← اختر المستودع. سيكتشف Next.js تلقائيًا.
2. **Environment Variables** (Production):

| المتغير | القيمة |
|---|---|
| `NEXT_PUBLIC_SITE_URL` | رابط الموقع النهائي، مثل `https://okaz.vercel.app` |
| `SUPABASE_URL` | من الخطوة 1 |
| `SUPABASE_SERVICE_ROLE_KEY` | من الخطوة 1 |
| `ADMIN_PASSWORD` | كلمة مرور طويلة (16 حرفًا فأكثر) تُسلَّم للمكتب التنفيذي |
| `SESSION_SECRET` | نص عشوائي من 48 حرفًا، يُولَّد بالأمر أدناه |

```powershell
node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"
```

3. **Deploy**.

## 4. بعد النشر
- افتح `/admin` وسجّل الدخول، ثم أضف أول إعلان.
- جرّب التسجيل من `/join` بهاتفك.
- لتغيير كلمة مرور القادة: عدّل `ADMIN_PASSWORD` في Vercel ← **Redeploy**.
- لطرد كل الجلسات المفتوحة: غيّر `SESSION_SECRET` ← **Redeploy**.

## الأمان باختصار
- كل البيانات تُتحقق منها في الخادم (zod)، وقيود إضافية داخل قاعدة البيانات.
- RLS مفعّل وصلاحيات `anon`/`authenticated` مسحوبة: لا وصول مباشر للجداول من الإنترنت.
- حدّ للمحاولات في قاعدة البيانات: 5 تسجيلات لكل عنوان كل 10 دقائق، و5 محاولات دخول كل 15 دقيقة.
- جلسة القادة: كعكة `httpOnly` + `secure` + `SameSite=Strict` موقّعة بـ HMAC، مدتها 12 ساعة.
- ترويسات CSP وHSTS وX-Frame-Options، وتصدير Excel محمي من حقن الصيغ.
- لوحة القادة و`/api` مستبعدة من محركات البحث.

## صيانة المحتوى
- القادة: [`src/content/leaders.ts`](src/content/leaders.ts) + الصور في `public/leaders/`.
- التخصصات واللجان وأرقام التواصل: [`src/content/site.ts`](src/content/site.ts).
- الشعار وصورة المشاركة: `npm run build:logo`.
