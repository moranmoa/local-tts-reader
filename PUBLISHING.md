# פרסום התוסף — Chrome, Firefox, Edge ו-Opera

## 0. בנייה
```powershell
node build.mjs
```
נוצרים:
- `dist/local-tts-reader-chrome-<version>.zip` — להעלאה ל-Chrome Web Store
- `dist/local-tts-reader-firefox-<version>.zip` — להעלאה ל-addons.mozilla.org (AMO)

בכל עדכון: מעלים את `version` ב-[manifest.json](manifest.json) ובונים מחדש. החנויות לא מקבלות אותה גרסה פעמיים.

## עדכון גרסה — תזכורת זריזה

| חנות | קובץ | איפה לוחצים |
|---|---|---|
| **Firefox** (AMO) | `dist/local-tts-reader-firefox-<version>.zip` | My Add-ons → Local TTS Reader → **Upload New Version** → מעלים → Release Notes + Notes to Reviewer → **Submit Version** |
| **Chrome** | `dist/local-tts-reader-chrome-<version>.zip` | לוחצים על שם התוסף → **חבילה** → **העלאת חבילה חדשה** → **שליחה לבדיקה** |
| **Edge** | אותו zip של Chrome | Edge → Local TTS Reader → **Packages** → **Replace** → **Continue** → **Publish** + Notes for certification |

- אין צורך לשנות את דף החנות או את הפרטיות, אלא אם נוספו הרשאות.
- זמני בדיקה: Firefox כמה דקות עד יום, Chrome שעות עד יומיים, Edge עד 7 ימי עבודה.
- ב-Edge אי אפשר להגיש גרסה חדשה כל עוד הקודמת **In review** (או מחכים, או **Cancel submission**).

## 1. בדיקה מקומית לפני פרסום
**Chrome:** `chrome://extensions` → Developer mode → Load unpacked → התיקייה הראשית (או `dist/chrome`).

**Firefox:** `about:debugging#/runtime/this-firefox` → Load Temporary Add-on → בוחרים את `dist/firefox/manifest.json`.
התוסף נשאר טעון רק עד שסוגרים את Firefox.

בדיקת תקינות של Mozilla (מוריד את הכלי מ-npm):
```powershell
npx web-ext lint --source-dir dist/firefox
```

## 2. Chrome Web Store
1. נרשמים ב-https://chrome.google.com/webstore/devconsole (תשלום רישום חד-פעמי של 5$).
2. **New item** → מעלים את ה-zip של Chrome.
3. **Store listing:** תיאור, קטגוריה (Accessibility), אייקון 128 (`icons/icon-128.png`), לפחות צילום מסך אחד בגודל 1280×800 או 640×400.
4. **Privacy practices:** ממלאים את ההצדקות (טקסט מוכן למטה), ומסמנים שהתוסף לא אוסף נתונים.
5. **Submit for review.** בגלל `<all_urls>` הבדיקה יכולה לקחת יותר זמן מהרגיל (בדרך כלל ימים, לפעמים יותר).

## 3. Firefox (AMO)
1. לפני ההעלאה הראשונה משנים את `FIREFOX_ID` ב-[build.mjs](build.mjs) למזהה משלך (למשל `local-tts-reader@your-domain`) ובונים מחדש. אחרי ההעלאה הראשונה אי אפשר לשנות אותו.
2. נכנסים ל-https://addons.mozilla.org/developers/ (חינם) → **Submit a New Add-on**.
3. בוחרים:
   - **On this site** — מפורסם ב-AMO ומופיע בחיפוש.
   - **On your own** — AMO רק חותם על הקובץ ומחזיר `.xpi` שאפשר להתקין ולהפיץ לבד.
4. מעלים את ה-zip של Firefox. הקוד לא מכווץ ולא עבר minify, אז אין צורך להגיש קוד מקור בנפרד.
5. ממלאים תיאור ומדיניות פרטיות (טקסט למטה).

## 4. Microsoft Edge Add-ons (חינם)
מעלים את **אותו zip של Chrome**. ב-Edge יש `chrome.tts`, והתוסף משתמש רק בקולות המקומיים (קולות "Online (Natural)" של Edge נשלחים לשרת, אז הם לא מופיעים).

1. **בדיקה מקומית:** `edge://extensions` → Developer mode → **Load unpacked** → `dist/chrome`.
2. נרשמים ב-https://partner.microsoft.com/dashboard/microsoftedge/ (חשבון Microsoft, חינם) → **Create new extension**.
3. **Packages:** מעלים `dist/local-tts-reader-chrome-<version>.zip`.
4. **Availability:** Public, כל השווקים.
5. **Properties:** Category: *Accessibility*. Privacy policy: *No* (התוסף לא אוסף מידע אישי). Website: `https://github.com/moranmoa/local-tts-reader`. Support contact: אותו קישור עם `/issues` בסוף.
6. **Store listings → English:** תיאור (למטה), לוגו `store/edge/logo-300x300.png`, צילומי מסך `store/edge/screenshot-*.png`, Small promotional tile `store/edge/promo-tile-440x280.png`, Search terms (למטה).
7. **Submit** → ב-*Notes for certification* מדביקים את ה-Notes for reviewers (למטה). הבדיקה לוקחת עד 7 ימי עבודה.

**עדכון גרסה:** בדף התוסף → **Update** → מעלים zip חדש → Continue → Publish.

## 5. Opera add-ons (חינם)
גם כאן מעלים את **אותו zip של Chrome**.

1. **בדיקה מקומית קודם, חובה:** `opera://extensions` → Developer mode → **Load unpacked** → `dist/chrome`. לבדוק ש-▶ Play מקריא. אם Opera לא מקריא, לא להגיש ולספר לי.
2. נרשמים ב-https://addons.opera.com/developer/ (חשבון Opera, חינם) → **Upload new extension** → מעלים את ה-zip.
3. **General:** Category: *Accessibility*. License: *All rights reserved*. Homepage: קישור ה-GitHub.
4. **Translations → English:** Summary, Description (למטה).
5. **Images:** Icon `store/opera/icon-64x64.png`, Screenshots `store/opera/screenshot-*.png` (612×408).
6. **Submit for moderation.** ב-Opera הבדיקה יכולה לקחת כמה שבועות.

**עדכון גרסה:** בדף התוסף → **Versions** → Upload new version.

## 6. טקסטים מוכנים להדבקה (באנגלית)

**Short description / Summary (Edge, Opera):**
> Read text aloud with your computer's own voices – a selection, a whole page, pasted text, or a live Twitch / YouTube chat. Nothing leaves your device.

**Description (Edge, Opera):**
```
Local TTS Reader reads text aloud with the voices already installed on your computer. No account, no cloud, nothing is sent anywhere.

• Read selected text – select and click the icon, right-click → Read aloud, or Alt+Shift+R.
• Read the whole page – menus and navigation are skipped.
• Paste any text and press Play – works for PDFs too.
• Live chat – Read section finds the chat on Twitch, YouTube, Kick and other sites and reads new messages as they arrive. In fast chats only the newest ones are read.
• Every language – the language of each sentence is detected and read with a matching installed voice. Pick a voice per language, or a different voice for each chat user.
• Now reading list – pause, go back or forward, or click any paragraph to jump there.
• Speed and volume controls.

Privacy: all text is read on your device with local voices. The extension collects no data.
Missing a language? The ⚠ button explains how to add a voice on Windows, macOS and Linux.
```

**Search terms (Edge, עד 7):** `text to speech`, `read aloud`, `tts`, `twitch chat`, `youtube chat`, `accessibility`, `offline voices`

**Notes for reviewers / certification (Edge, Opera):**
```
No remote code and no network requests: text is spoken with chrome.tts, local voices only.
<all_urls> is needed so the user can read any page, including live chats inside iframes (YouTube live chat), and keep reading new chat messages.
Test: open any article, click the icon, press ▶ Play. For live chat: open a Twitch stream, click ⌖ Read section, press Enter.
Source: https://github.com/moranmoa/local-tts-reader (not minified, build: node build.mjs)
```

## 7. טקסטים ל-Chrome ו-Firefox (באנגלית)

**Single purpose (Chrome):**
> Reads web page text aloud using the computer's local text-to-speech voices: selected text, the whole page, or a user-chosen section such as a live chat.

**Permission justifications:**
- `tts` — Speaks text with the browser's text-to-speech engine, restricted to local (offline) voices.
- `storage` — Saves the user's voice and speed settings.
- `scripting` — Reads the selected text, the page text, or the section the user picks, only after the user clicks the extension.
- `contextMenus` — Adds a "Read selected text aloud" item to the right-click menu.
- `activeTab` — Accesses the current tab when the user invokes the extension.
- Host permission `<all_urls>` — The user can read any page, including live chats inside iframes (e.g. YouTube live chat), and the chosen chat section keeps being read as new messages arrive.

**Privacy policy:**
> Local TTS Reader does not collect, store, or transmit any personal data. Page text is read only on the user's device and is spoken with local text-to-speech voices; it is never sent to any server. The only stored data is the user's voice and speed preference, kept in the browser's extension storage.

בחנות של Chrome צריך לפעמים לתת קישור למדיניות הפרטיות. אפשר לשים את הטקסט הזה בדף פשוט, למשל ב-GitHub Pages או ב-Gist ציבורי.
