# تشغيل ونشر spotCinema على Cloudflare

Cloudflare Workers يستضيف الواجهة العربية وكل ملفات `public/`. GitHub Actions يسحب بيانات elCinema ويشغّل اختبارات المشروع، ثم ينشر نتيجة السحب مع الواجهة. Claude Code يفتح المشروع على جهازك، ويقدر يراجع ويعدّل الملفات ويشغّل أوامر المعاينة.

## 1. افتح المشروع في Claude Code

فك الضغط وافتح الـTerminal داخل مجلد `spotcinema-cloudflare`. استخدم Node.js 24، وبعدها شغّل:

```bash
claude
```

انسخ الرسالة دي في Claude Code:

> افتح مشروع spotCinema الحالي واقرأ CLAUDE.md وDEPLOY-CLOUDFLARE.md. ابدأ بـ npm ci ثم npm test ثم npm run deploy -- --dry-run. شغّل npm run preview واديني رابط المعاينة. جرّب اختيار فيلم، ثم محافظة ومنطقة وتأكد إن النتائج بتتحدث. بعد المعاينة ساعدني أجهز أول نشر من GitHub Actions إلى Cloudflare Workers. خلّيني أدخل مفاتيح Cloudflare بنفسي في GitHub Secrets.

لو هتستخدم Claude Code على الويب، ارفع الملفات إلى GitHub أولًا، وبعدها افتح الـrepository من Claude Code. ملف `public/data/snapshot.json` بيتولّد محليًا وGit بيتجاهله، فشغّل `npm run snapshot` بعد تنزيل الكود من GitHub لو عايز تعاين ببيانات جديدة. تعليمات تشغيل Claude متاحة في [Claude Code Docs](https://code.claude.com/docs/en/overview).

## 2. جرّب المشروع على جهازك

```bash
npm ci
npm test
npm run preview
```

افتح عنوان localhost اللي يظهر في الـTerminal. الأرشيف فيه نسخة قديمة من البيانات لاختبار الواجهة والفلاتر. أول تحديث ناجح هو اللي يجيب المواعيد المتاحة وقت النشر. لاختبار سحب جديد من جهازك قبل المعاينة، شغّل `npm run snapshot`. ده ممكن ياخد وقت حسب عدد الأفلام وسرعة elCinema.

لو بيئة التشغيل عندك ما سمحتش لـ Wrangler بفتح سيرفر المعاينة، شغّل `npm start` وافتح `http://localhost:3000` لاختبار الواجهة.

## 3. جهّز حساب Cloudflare

1. افتح **Workers & Pages** واعمل إعداد لاسم النطاق الفرعي `workers.dev` لو أول مرة تستخدمه.
2. خُد **Account ID** من الحساب اللي هتنشر عليه.
3. من **Account API Tokens → Create Token**، اختار سياسة **Edit Cloudflare Workers** وقيّدها على الحساب المطلوب.
4. اسم الـWorker مضبوط على `spotcinema` في `wrangler.jsonc`. عدّله قبل الرفع لو عايز اسم تاني أو لو عندك Worker بنفس الاسم وتحب تحتفظ به منفصل.

راجع [مصادقة Wrangler في GitHub Actions](https://developers.cloudflare.com/workers/ci-cd/external-cicd/github-actions/) و[إعداد workers.dev](https://developers.cloudflare.com/workers/configuration/routing/workers-dev/).

## 4. ارفع الكود وشغّل أول تحديث

1. أنشئ repository جديد على GitHub بفرع `main`، أو اجمع التعديلات مع مشروعك الحالي. ارفع **محتويات** مجلد المشروع، بما فيها `.github/` و`.nvmrc` و`wrangler.jsonc`. داخل المشروع الحالي، نسخة Cloudflare تعدّل الملف `.github/workflows/daily-snapshot.yml` نفسه.
2. افتح **Settings → Secrets and variables → Actions → New repository secret**. ضيف القيمتين:

   | اسم الـSecret | القيمة |
   | --- | --- |
   | `CLOUDFLARE_ACCOUNT_ID` | Account ID من Cloudflare |
   | `CLOUDFLARE_API_TOKEN` | الـAPI Token اللي عملته للنشر |

3. افتح **Actions → Daily cinema snapshot → Run workflow → main → Run workflow**. لو أول رفع بدأ تشغيل قبل إضافة الـSecrets، اعمل تشغيل جديد بعد إضافتهم.
4. افتح خطوة **Deploy to Cloudflare Workers** بعد نجاحها وخُد رابط الموقع من الـlog. الصيغة المعتادة هي `https://spotcinema.<your-subdomain>.workers.dev`.
5. افتح الموقع وتأكد من تاريخ **آخر تحديث**. اختار فيلم، وبعده محافظة، ثم منطقة أو أكتر.

لو هترفع من الـTerminal إلى repository جديد وفارغ، افتح مجلد المشروع وعدّل رابط `OWNER/REPO` قبل التشغيل:

```bash
git init -b main
git add .
git commit -m "Deploy spotCinema to Cloudflare Workers"
git remote add origin https://github.com/OWNER/REPO.git
git push -u origin main
```

### لو عايز تنشر من جهازك مباشرة

من نفس المجلد، شغّل الأوامر بالترتيب وتوقف عند أي خطأ:

```bash
npm ci
npm test
npm run snapshot
npx wrangler login
npm run deploy
```

النشر اليدوي يرفع نسخة واحدة. عشان التحديث اليومي، كمّل إعداد GitHub Actions.

## هل التحديث اليومي ممكن بالكامل على Cloudflare (Cron + KV/D1)؟

راجعت الحدود الرسمية لخطة Workers المجانية: **50 subrequest لكل تشغيل** و**10 ms CPU** لكل Cron Trigger. السحب الكامل (15 فيلم × 7 أيام × عشرات السينمات، مع طلب منفصل لأسعار كل سينما في كل يوم) بيحتاج آلاف الطلبات بفاصل 450ms بين كل طلب، يعني أكتر من 50 طلب بعشرات المرات وبوقت حوالي ساعة. عشان كده Cron Trigger على الخطة المجانية مش كفاية، وتقسيمه على Queues أو Workflows بيزود التعقيد وبيقرّب من حدود الخطة المجانية.
KV وD1 كمخزن مناسبين (الـ snapshot حوالي 1MB)، لكن المشكلة في السحب مش في التخزين.
**القرار:** نكمل على GitHub Actions (مجاني وبيشتغل 90 دقيقة كحد أقصى)، والنشر بيحصل على Cloudflare Workers Static Assets. ملاحظة: لو elCinema حجب عناوين GitHub Actions، شغّل `npm run snapshot` من جهازك ثم `npm run deploy`.

## آخر بيانات ناجحة (Fallback)

- لو السحب فشل في التشغيل اليومي: **مفيش نشر**، والموقع يكمل على آخر نسخة منشورة، والـ workflow يظهر بالأحمر عشان تعرف.
- لو السحب فشل في push كود أو تشغيل يدوي: الـ workflow ينزّل `snapshot.json` من الموقع المنشور ويرفع الكود الجديد بيه، بشرط تضيف **Repository variable** اسمه `SITE_URL` (مثلًا `https://spotcinema.<subdomain>.workers.dev`) من **Settings → Secrets and variables → Actions → Variables**.
- اختياري: متغير `ELCINEMA_USER_AGENT` بإيميلك الحقيقي، مثال: `SpotCinema/0.8.0 (+you@example.com)`.
- قبل أي نشر، `npm run verify:snapshot` بيرفض الملف لو مفيهوش أفلام أو محافظات أو مواعيد قادمة أو أقدم من 36 ساعة.

## روابط الحجز

الرابط المباشر `/en/booking/<movie>/<theater>/` بيظهر بس لو elCinema بتعرض زر "Buy tickets" لنفس الفيلم في صفحة السينما. لو مفيش، الموقع بيعرض زر "صفحة السينما على elCinema" بدل رابط حجز غير حقيقي.

## التحديث اليومي والأخطاء

- الجدولة على 03:17 UTC، يعني 5:17 صباحًا في القاهرة في التوقيت الشتوي و6:17 صباحًا في التوقيت الصيفي، حسب تشغيل GitHub.
- زر **تحديث** في الموقع يقرأ أحدث نسخة منشورة. لو محتاج تبدأ سحب جديد من elCinema دلوقتي استخدم **Run workflow**.
- لو elCinema رجّع `502` أو `503` أو `504`، الكود بيحاول تاني تلقائيًا. لو السحب فشل أو ما رجّعش أي ميعاد جاي أو أي محافظة للسينمات، النشر بيتخطّى والموقع يكمل بآخر نسخة ناجحة. راجع أول رسالة خطأ في **Build current cinema snapshot**.
- لو السحب نجح والنشر فشل، راجع خطوة **Deploy to Cloudflare Workers** وتأكد من اسم الـWorker والـSecrets وصلاحية النشر.
- لو الـworkflow متوقف في repository عام غير نشط، فعّله من **Actions**. لو الـrepository خاص، راجع رصيد دقائق GitHub Actions. راجع [تفعيل الـworkflow](https://docs.github.com/en/actions/how-tos/manage-workflow-runs/disable-and-enable-workflows) و[الفوترة](https://docs.github.com/en/actions/concepts/billing-and-usage).

## ملفات المشروع

| المسار | دوره |
| --- | --- |
| `public/index.html` | تصميم الموبايل، الأفلام والبحث، فلاتر المحافظات والمناطق، الأسعار وأقرب ميعاد |
| `public/location-utils.js` | استخراج المحافظات والمناطق من سينمات الفيلم وترجمة الأسماء المتاحة |
| `public/time-utils.js` | ترتيب المواعيد القادمة حسب الساعة والمسافة عند التعادل |
| `scripts/build-snapshot.js` | جمع البيانات والتحقق منها قبل حفظها |
| `src/` | قراءة بيانات elCinema والـAPI المحلي الاختياري |
| `wrangler.jsonc` | إعداد Cloudflare Workers Static Assets |
| `.github/workflows/daily-snapshot.yml` | التحديث المجدول واليدوي والنشر |
