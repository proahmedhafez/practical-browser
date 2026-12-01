# Practical Browser

A small, fast browser shell built on Electron 45.5.0 (Chromium) for people on slow or capped internet and modest laptops. Arabic and English, full right-to-left support. Own interface: top bar, floating bottom dock for tabs and apps, bookmarks as a dock folder.

**Status (honest):** developed and tested on Linux in a virtual display. A Windows installer config exists but has **never been built or run on Windows**, and no signed build exists. Treat Windows as untested. See [TESTING-ON-WINDOWS.md](docs/TESTING-ON-WINDOWS.md) and [WINDOWS-STATIC-REVIEW.md](docs/WINDOWS-STATIC-REVIEW.md). All screenshots below are "Linux Electron 45.5.0 virtual-display test, NOT Windows".

## Features
- Day, night or follow-system look; accent colours; custom new-tab wallpaper. The default look stays unless you change it.
- Arabic / English, RTL layout, IBM Plex Sans Arabic.
- Bookmarks folder in the dock, save button, import and export; history, downloads, passwords (CSV import) pages with a back arrow.
- Split view, side panel, find in page, private tabs.
- Screenshot button: selected area, visible part or full page, then copy or save.
- Privacy and data saving: HTTPS-only option, pop-up blocking (heuristic), ad and tracker host blocking, Do Not Track / GPC, clear browsing data, per-site permissions (notifications, camera/mic, location) with a remove button.
- Passwords are stored only through the OS keystore (Electron safeStorage); if it is unavailable nothing is stored in plain text.

## Why it's useful
Light on data and clicks: sensible defaults (Google search, privacy toggles one tap away), everything in one settings page with search, and a layout that works the same in Arabic and English.

## Not done / limits
No auto-update yet (update host not chosen). No browser extensions. No password autofill. Chrome/Edge password import is not possible; CSV import only. Real Windows DPAPI, the Windows installer, signing and GPU smoothness are unverified.

## Build
See [BUILD.md](docs/BUILD.md).

## Screenshots (Linux test, not Windows)
![new tab, night](screenshots/N-dark-newtab.png)
![settings, night](screenshots/N-settings-top-dark-en.png)
![Arabic new tab, day](screenshots/N-light-newtab-ar.png)
![history with back arrow, Arabic day](screenshots/N-back-arrow-history-light-ar.png)
![accent colours](screenshots/N-accent-swatches-dark-en.png)
![wallpaper](screenshots/N-wallpaper-accent-dark-en.png)
![site permissions](screenshots/N-perm-list.png)
![screenshot menu](screenshots/N-shot-menu.png)
![full page capture preview](screenshots/N-shot-fullpage-preview.png)

---

# متصفح عملي (Practical Browser)

متصفح خفيف مبني على Electron 45.5.0 (كروميوم) للإنترنت المحدود والأجهزة المتوسطة. عربي وإنجليزي مع دعم كامل لاتجاه اليمين لليسار. شريط علوي ودوك عائم بالأسفل للتابات والتطبيقات، والعلامات المرجعية كمجلد في الدوك.

**الحالة بصراحة:** اتجرّب على لينكس فقط. إعداد مثبّت ويندوز موجود لكن **عمره ما اتبنى ولا اتشغّل على ويندوز**، ومفيش نسخة موقّعة. اعتبر ويندوز غير مجرَّب. كل الصور من اختبار لينكس وليست من ويندوز.

## المميزات
- مظهر نهاري / ليلي / حسب النظام، ألوان تمييز، وخلفية مخصصة للتبويب الجديد. الشكل الافتراضي ما بيتغيرش إلا لو اخترت.
- عربي / إنجليزي، RTL، خط IBM Plex Sans Arabic.
- مجلد العلامات في الدوك، حفظ واستيراد وتصدير؛ صفحات السجل والتنزيلات وكلمات المرور (استيراد CSV) وفيها سهم رجوع.
- تقسيم الشاشة، لوحة جانبية، بحث في الصفحة، تابات خاصة.
- زر لقطة الشاشة: منطقة محددة أو الجزء الظاهر أو الصفحة كاملة، ثم نسخ أو حفظ.
- خصوصية وتوفير بيانات: HTTPS فقط، منع النوافذ المنبثقة (تقريبي)، حظر الإعلانات والمتتبعات، عدم التتبع، مسح بيانات التصفح، وأذونات لكل موقع (إشعارات، كاميرا/مايك، موقع) مع زر إزالة.
- كلمات المرور تتخزن فقط عبر مخزن النظام الآمن؛ لو مش متاح مفيش تخزين نصي.

## لسه ناقص
مفيش تحديث تلقائي، ولا إضافات، ولا تعبئة تلقائية لكلمات المرور. DPAPI الحقيقي ومثبّت ويندوز والتوقيع غير متحقَّق منها.
