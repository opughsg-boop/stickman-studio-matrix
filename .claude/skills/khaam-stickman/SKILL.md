---
name: khaam-stickman
description: «ستيكمان خام» makes 9:16 story Shorts (60-75 s) with flat 2D characters inside a 3D toon world, one-word Arabic captions under the picture and a Saudi narrator, all in code (three.js rendered by HyperFrames), no video generator. Use it when the user types «ثبّت المهارة» with this skill's zip, «سوّ لي فيديو ستيك مان عن: …», «أعطني عشر أفكار», or asks to change a stickman film in words («خلّ فهد يبتسم», «الوقت مغرب», «أسرع»).
---

# «ستيكمان خام»

The user is an Arab creator, often new to code. Talk in Gulf Arabic, short, one step at a time. Every message the user
reads is Arabic. The messages below marked **send** are sent word for word: fill only the `{…}` parts. Do the work
yourself (files, commands, checks); the user only types the short replies shown here.

Paths: the skill lives in `.claude/skills/khaam-stickman/` inside the user's folder (`$S` below). Run every script from
the user's folder. The user's folder holds `أفكار/` (plans), `شخصيات/` (the cast), `جاهز/` (finished films), and later
`صوت/` (voice files).

## 0. Install («ثبّت المهارة»)
1. Find the zip: the file the user dropped (its path is in the message), else `khaam-stickman.zip` in the folder or in
   Downloads.
2. Unzip it so that `.claude/skills/khaam-stickman/SKILL.md` exists in the user's folder (Windows: PowerShell
   `$ProgressPreference = 'SilentlyContinue'; Expand-Archive -Force "<zip>" ".claude\skills"`, the first part stops a
   red progress error that means nothing; Mac: `unzip -o "<zip>" -d .claude/skills`). The zip holds one folder,
   `khaam-stickman/`.
3. If `node -v` fails, **send** I-NODE, wait for «نعم», install Node (`winget install OpenJS.NodeJS.LTS` / `brew install node`).
4. Run `node $S/scripts/install.mjs`. It prints JSON: versions, `missing`, the folders it made.
5. If `missing` is not empty, **send** I-ASK, wait for «نعم», run `node $S/scripts/install.mjs --fix ffmpeg` and/or
   `--fix browser`, then run the check again. When nothing is missing, **send** I-OK.

I-NODE: «عشان أشتغل، أحتاج Node على جهازك، وهو مو موجود.
أنزّله لك الحين؟ اكتب: نعم»

I-ASK: «قبل نبدأ، ناقص عندك: {الناقص: ffmpeg (لتركيب الصوت والفيديو) / متصفح الرندر (يرسم الفيديو)}.
أنزّله لك الحين؟ يحتاج دقايق، ومرة وحدة بس.
اكتب: نعم»

I-OK: «تم التثبيت ✅
جهازك جاهز:
• Node {نسخة Node}
• ffmpeg {نسخة ffmpeg}
• متصفح الرندر
سوّيت لك ثلاث مجلدات:
• أفكار: الأفكار والخطط
• شخصيات: أبطال قصصك
• جاهز: الفيديوهات الجاهزة

ابدأ بوحدة من ثنتين:
• سوّ لي فيديو ستيك مان عن: [فكرتك]
• أعطني عشر أفكار»

## 1. The idea
- «أعطني عشر أفكار» → **send** D-FIELD.
- The user names a field (a number or words) → write ten ideas by `reference/ideas.md` and **send** D-TEN.
- The user picks a number, or types «سوّ لي فيديو ستيك مان عن: …» → go to the plan.

D-FIELD: «من أي مجال تبي الأفكار؟
١. تاريخ
٢. علوم
٣. سيارات واختراعات
٤. فلوس
٥. حياة يومية
اكتب الرقم أو اسم المجال»

D-TEN: «عشر أفكار من {المجال}:

١. {ليش/كيف …؟}
{سطر واحد: وش يصير في القصة}

٢. …
(إلى ١٠)

اختر رقم، وأكتب لك الخطة كاملة»

## 2. The plan: ONE message, then the storyboard
1. Read `reference/story.md` (the eight beats, the Saudi writing, the facts) and `reference/kit.md` (what the world, the
   cast, the camera and the inserts can do).
2. Write `أفكار/{العنوان}/plan.json`: the script split into caption phrases, ONE shot per phrase (each shot's `say` is its
   phrase; the phrases joined are the whole script), the cast, the props, the inserts, the cover and the caption.
   Save each character also as `شخصيات/{الاسم}.json` (the look only), and reuse a saved one when the name comes back.
3. **Send** the plan message P (one message).
4. Run `node $S/scripts/build.mjs board "أفكار/{العنوان}/plan.json"` (about a minute). Open the sheet it writes
   (`أفكار/{العنوان}/لوحة القصة.jpg`) and look at it yourself: a face cut by the frame, a sign that reads wrong, an
   empty frame → fix the plan and run it again. Then **send** P-BOARD.
5. «موافق» → the voice. Any change in words → edit the plan, show the changed part in one short message, run the board
   again only if a picture changed.

P: «الخطة: {العنوان}

النص ({عدد الكلمات} كلمة، قرابة {الثواني} ثانية):
١. البداية: {…}
٢. اللي على المحك: {…}
٣. الخصم: {…}
٤. التحدي: {…}
٥. تكبر السالفة: {…}
٦. {الشرح أو الصدمة، حسب القصة}: {…}
٧. {…}
٨. النهاية: {…}

الشخصيات:
• {الاسم}: {شكله} (وجوهه: {٢-٣ وجوه})
• …

العالم: {الأماكن والوقت}

اللقطات ({العدد}، لقطة لكل جملة):
١. «{الجملة}»: {الكاميرا والمكان}
٢. …

الشرح: {ورقة الشرح وش فيها}

الصوت: راوي سعودي أصممه لك في ElevenLabs، أو صوتك أنت (تسجله من جوالك)»

P-BOARD: «لوحة القصة: أفكار/{العنوان}/لوحة القصة.jpg ({العدد} لقطات من الفيلم)
اكتب «موافق»، أو غيّر أي شي بكلامك»

## 3. The voice
**Send** V-ASK. The user answers:
- **«١» (a narrator designed for them):**
  1. `node $S/scripts/voice.mjs key`. If the key is missing it makes the file `مفتاح الصوت.txt` → **send** V-KEY and
     wait for «تم». Never ask for the key in the chat, never print it.
  2. Write the TTS text: `أفكار/{العنوان}/tts.txt` = the script with harakat on every word the voice could misread
     (`reference/story.md` § the voice), and at most two or three feeling tags at real reactions.
  3. Design: `node $S/scripts/voice.mjs design --desc "{English description: Saudi male storyteller, age, warm, smiling,
     quick, mid-low pitch, close microphone}" --text-file "أفكار/{العنوان}/preview.txt"` (preview = 150-250 characters of
     the script). It saves three voices in `صوت/تصميم {n}/` and measures each one's pitch and pace (`design.json`).
     Describe them in words, never numbers: under 120 Hz «أعمق», 120-145 «وسط», over 145 «أخف»; the quickest of the
     three «أسرع», the slowest «رايق». The script suggests one (`suggest`). **Send** V-PICK.
  4. The user picks → `voice.mjs save --round {n} --pick {رقم} --name "{اسم}"`, then
     `voice.mjs say --film "{العنوان}" --text-file "أفكار/{العنوان}/tts.txt"` (Eleven v4; the take and its word
     timings go to `صوت/{العنوان}/`, so every film keeps its own voice and a later change to it still builds right).
     A narrator saved for an earlier film (`صوت/voice.json`) is used again: skip the design unless the user asks for a
     new voice.
  5. `voice.mjs tighten --film "{العنوان}"` (pauses longer than 0.25 s cut to 0.18 s, only inside silence; the words
     keep their own speed; it always starts from the raw take). If the take is still over 75 s, shorten the script by
     a line or two and voice it again; never speed the voice up.
- **«٢» (their own voice):** **send** V-OWN; when the file is in `صوت/`, run
  `node $S/scripts/listen.mjs "صوت/{الملف}" --film "{العنوان}"` (Whisper on the device; it writes
  `صوت/{العنوان}/words.json`). The first Whisper run on a computer downloads whisper.cpp and
  the model (about 1.5 GB) once: before it, **send** V-MODEL and wait for «نعم». If the user also dropped captions of
  that recording (`.srt`, `.vtt` from a phone editor), add `--transcript "صوت/{ملف الترجمة}"`: they are imported and
  Whisper is not needed. `listen.mjs` prints `{"ok":true,"words":…}`; the build matches those words to the script.
Then go straight to the build (no extra question).

V-ASK: «الصوت، أي واحد تبي؟
١. راوي سعودي أصممه لك في ElevenLabs (يحتاج مفتاحك مرة وحدة)
٢. صوتك أنت: تسجّل النص من جوالك
اكتب ١ أو ٢»

V-KEY: «سوّيت لك ملف «مفتاح الصوت.txt» في مجلدك.
افتحه، والصق فيه مفتاح ElevenLabs، واحفظه، واكتب: تم
(لا تكتب المفتاح هنا في المحادثة)»

V-PICK: «صممت لك ثلاث أصوات في «صوت/تصميم {n}»:
١. {وصفه بالكلام، مثل: أعمق وأسرع}
٢. …
٣. …
اسمعها واكتب رقم اللي يعجبك (أنصحك بـ {رقم}: {السبب بكلمتين})»

V-OWN: «سجّل النص اللي في الخطة بصوتك، بهدوء وبدون موسيقى، وحط الملف في مجلد «صوت» (mp3 أو m4a أو wav)، واكتب: تم»

V-MODEL: «عشان أسمع تسجيلك وأوقّت كل كلمة على جهازك، أحتاج أنزّل Whisper مرة وحدة (قرابة 1.5 قيقا، ودقايق).
أنزّله الحين؟ اكتب: نعم»

## 4. Build and deliver
1. `node $S/scripts/build.mjs film "أفكار/{العنوان}/plan.json"`. It renders (HyperFrames, 2 workers), makes the effects
   and the light bed, mixes to −14 LUFS and writes `جاهز/{العنوان}/`. A 70-second film takes about 3-10 minutes.
2. Self-check before you answer: open `جاهز/{العنوان}/فحص/ورقة كل ثانية.jpg` and look at every frame (no blank
   frame, Arabic joined and right to left, no face or sign cut by the edge, the caption readable); read
   `فحص/تقرير.json` (`blank_frames` 0, `edge_band` 0, `lufs` about −14, the length). Fix and build again if
   something is off:
   a person cut by the edge in a two-person shot → that shot's `cam.dist` 1.15-1.3 or the two closer together; a lone
   person cut → move `cam.on` toward him or him toward the middle; a mark over a sign → its `dx`/`dy`. To check a
   few shots fast, put their numbers in the plan's `board`, run the board (about 20 s), then put the list back.
3. **Send** B-DONE.

B-DONE: «جاهز ✅ «{العنوان}»
• الفيديو: جاهز/{العنوان}/{العنوان}.mp4 ({الثواني} ثانية، 1080×1920)
• الغلاف: جاهز/{العنوان}/غلاف.jpg
• العنوان والكابشن: جاهز/{العنوان}/العنوان.txt والكابشن.txt
البناء خلص في {الدقائق} دقيقة.
تبي تغيّر شي؟ قله بكلامك، مثل: خلّ {اسم بطل هذا الفيديو} يبتسم، الوقت مغرب، أسرع»

## 5. Changes in words
Edit `plan.json`, build again with the same voice, and **send** B-DONE again with one line on what changed.
- «خلّ {الاسم} يبتسم» → that character's `face` becomes `smile` (or `happy`) in the shots the user means; if they name
  no moment, the closing shots where he appears.
- «الوقت مغرب» → `time: "sunset"` on every shot in the world (`noon`, `afternoon`, `sunset`, `night`, `dawn` exist).
- «أسرع» (or «أسرع شوي») → `voice.mjs tighten --film "{العنوان}" --faster`: from the raw take and inside silence only, it
  picks the gentlest pause setting that makes the voice at least 6% shorter than the film's current take (one «أسرع» on
  the sample: 73.8 → 68.4 s), then build again with a shorter `tail`. Never speed the voice up after it is made. If its
  reply says `"enough": false` (the pauses are already as short as they go), add one line under B-DONE: «تبي أسرع من
  كذا؟ أشيل كم جملة من النص وأسجّله من جديد».
- Colours, clothes, a new prop or a new shot → `cast`, `props`, `shots`.

## Rules for every film
- On-screen text has no harakat and no punctuation at the end; only a real question keeps its «؟» (a cover that
  asks: «ليش سيارتك / تقطر ماي؟»). Never write «خذ» anywhere the user or viewer reads.
- Facts are right: the «why» is true, and the analogy matches it.
- No brand, logo or real company in the world (plain cans, plain cars, made-up shop names).
- One caption word at a time, on its spoken word; a new shot about every 1-1.5 seconds.
- The cast is the same in every shot by construction (one rig, the look from `cast`).
- Heavy work runs one job at a time; the render uses 2 workers.

*English footer: instructions for Claude for the free skill «ستيكمان خام»: install check, ten ideas, the one-message
plan with a rendered storyboard, a designed narrator (ElevenLabs) or the user's own voice (Whisper), the build into
جاهز, and changes in words; the Arabic messages are sent word for word.*
