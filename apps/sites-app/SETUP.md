# نظام المواقع: التشغيل والنشر

تطبيق واحد يعمل على **أندرويد** و**آيفون** و**المتصفح**، مبني بـ Expo (React Native)، وقاعدة بياناته وحساباته على Supabase.

- كل موقع يرى طلباته وحساباته فقط. الفصل مفروض في قاعدة البيانات نفسها (Row Level Security)، وليس في الواجهة فقط.
- المدير العام ومدير المشاريع يطّلعان على المواقع الخمسة كلها.
- الإشعارات بصوت تصل للجوال حتى وهو مقفول (عن طريق خدمة Expo Push التي توصلها لأندرويد وآيفون).
  - طلب جديد ← مدير المشاريع.
  - موافقة ← مسئول المشتريات والموقع الذي طلب.
  - تنفيذ ← مدير المشاريع والموقع.
  - رفض ← الموقع.
- في المتصفح يرنّ التنبيه والصفحة مفتوحة (ولو في تبويب خلفي)، بعد الضغط على «تفعيل التنبيه الصوتي».

## 1. قاعدة البيانات (Supabase، مجاني للبداية)

1. أنشئ مشروعًا على supabase.com.
2. من **SQL Editor** شغّل ملفات `supabase/migrations/` بالترتيب: `20261212000000_init.sql` ثم `20261213000000_site_team.sql`.
3. من **Authentication ← Sign In / Providers ← Email**: اترك البريد مفعّلًا. إن أردت أن يدخل الموظف مباشرة بدون رسالة تأكيد فأوقف «Confirm email».

## 2. خادم الإشعارات (Edge Function)

من مجلد `apps/sites-app` على جهازك:

```bash
npx supabase login
npx supabase link --project-ref <رمز-المشروع>
npx supabase secrets set NOTIFY_SECRET=<كلمة-سرية-طويلة-من-اختيارك>
npx supabase functions deploy notify --no-verify-jwt
```

ثم من **SQL Editor** شغّل (بنفس الكلمة السرية):

```sql
select vault.create_secret('https://<رمز-المشروع>.supabase.co/functions/v1/notify', 'notify_url');
select vault.create_secret('<نفس-الكلمة-السرية>', 'notify_secret');
```

## 3. ربط التطبيق

انسخ `.env.example` إلى `.env` واكتب فيه رابط المشروع والمفتاح العام (anon) من **Project Settings ← API**. ثم:

```bash
npm install
npx expo start --web     # تجربة على المتصفح
```

**أول حساب يُنشأ يصير المدير العام تلقائيًا**، فأنشئ حسابك أولًا. بعدها كل موظف ينشئ حسابه من التطبيق، وتحدد أنت دوره وموقعه من «الإعدادات».

## 4. نسخة المتصفح

```bash
npx expo export --platform web
```

يخرج مجلد `dist/`، ترفعه على أي استضافة ملفات ثابتة (Netlify أو Vercel أو Hostinger أو غيرها).

## 5. تطبيق أندرويد وآيفون (EAS Build، البناء في السحابة بدون Mac)

```bash
npx eas-cli login          # حساب Expo مجاني
npx eas-cli init           # يربط المشروع ويضيف projectId (لازم للإشعارات)
npx eas-cli env:create --name EXPO_PUBLIC_SUPABASE_URL --value <الرابط> --environment preview --environment production --visibility plaintext
npx eas-cli env:create --name EXPO_PUBLIC_SUPABASE_ANON_KEY --value <المفتاح> --environment preview --environment production --visibility plaintext
```

قبل البناء غيّر `com.example.sitessystem` في `app.json` إلى معرّف خاص بشركتك، مثل `com.yourcompany.sites`.

**أندرويد:**

1. الإشعارات على أندرويد تمر عبر Firebase Cloud Messaging. أنشئ مشروع Firebase وأضف تطبيق أندرويد بنفس المعرّف، ونزّل `google-services.json` إلى هذا المجلد، وأضف إلى `app.json` تحت `android`: `"googleServicesFile": "./google-services.json"`.
2. ارفع مفتاح حساب الخدمة (FCM V1) إلى Expo: `npx eas-cli credentials` ← Android ← Push Notifications.
3. ابنِ: `npx eas-cli build -p android --profile preview`، فيعطيك رابط ملف APK يثبّته الموظفون مباشرة. للنشر على Google Play استخدم `--profile production`، ويحتاج حساب مطوّر Google (25 دولارًا مرة واحدة).

**آيفون:** يحتاج حساب Apple Developer (99 دولارًا في السنة).

```bash
npx eas-cli build -p ios --profile production     # يجهّز الشهادات وإشعارات Apple تلقائيًا
npx eas-cli submit -p ios                          # يرفعه إلى TestFlight
```

ثم أضف الموظفين كمختبرين في TestFlight، أو انشره على App Store.

> ملاحظة: تطبيق Expo Go لا يستقبل إشعارات Push. جرّب الإشعارات على نسخة مبنية بـ EAS.

## الملفات

| الملف | ما فيه |
|---|---|
| `supabase/migrations/…_init.sql` | الجداول والصلاحيات ودوال الموافقة والتنفيذ ومشغّل الإشعارات |
| `supabase/functions/notify/` | يحدد من يُنبَّه ويرسل الإشعار |
| `App.tsx` | الدخول والتنقل بين الصفحات |
| `src/Requests.tsx` | طلبات المواد وسير الموافقة |
| `src/Accounts.tsx` | أرصدة المواقع وكشف الحساب |
| `src/Settings.tsx` | أسماء المواقع وفرقها (مدير المشروع، المهندس، مسئول العمال، أمين المستودع) وأدوار الموظفين |
| `src/push.ts` | تسجيل الجوال لاستقبال الإشعارات |
