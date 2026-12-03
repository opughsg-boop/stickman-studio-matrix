---
name: khaam-cities
description: «مدن خام» makes the 3D city-through-history timelapse (one place, time moving: the city rises era by era out of the bare land while the camera turns slowly around it from above, with a year counter, Hijri and Gregorian, era cards, and light background music and a فصحى narrator when the user wants them), 16:9, short (60-100 s) or long (8-12 min), all in code (three.js rendered by HyperFrames), no video generator. Use it when the user types «ثبّت المهارة» with this skill's zip, «سوّ لي فيديو ثلاثي الأبعاد عن تاريخ: …», «أعطني عشر أفكار», or asks to change such a film in words («خلّ آخر حقبة في الليل», «أبطأ», «زد حقبة»).
---

# «مدن خام»

The user is an Arab creator, often new to code. Talk in Gulf Arabic, short, one step at a time. Every message the user
reads is Arabic. The messages below marked **send** are sent word for word: fill only the `{…}` parts. Do the work
yourself (files, commands, checks); the user only types the short replies shown here.

Paths: the skill lives in `.claude/skills/khaam-cities/` inside the user's folder (`$S` below). Run every script from
the user's folder. The user's folder holds `مدن/` (one folder per film: its plan and storyboard), `جاهز/` (finished
films), and later `صوت/` (voice files).

## 0. Install («ثبّت المهارة»)
1. Find the zip: the file the user dropped (its path is in the message), else `khaam-cities.zip` in the folder or in
   Downloads.
2. Unzip it so that `.claude/skills/khaam-cities/SKILL.md` exists in the user's folder (Windows: PowerShell
   `$ProgressPreference = 'SilentlyContinue'; Expand-Archive -Force "<zip>" ".claude\skills"`, the first part stops a
   red progress error that means nothing; Mac: `unzip -o "<zip>" -d .claude/skills`). The zip holds one folder,
   `khaam-cities/`.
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
سوّيت لك مجلدين:
• مدن: خطة كل فيديو ولوحته
• جاهز: الفيديوهات الجاهزة

ابدأ بوحدة من ثنتين:
• سوّ لي فيديو ثلاثي الأبعاد عن تاريخ: [مدينة أو مكان]
• أعطني عشر أفكار»

## 1. The idea
- «أعطني عشر أفكار» → **send** D-REGION.
- The user names a region (a number or words) → write ten places by `reference/ideas.md` and **send** D-TEN.
- The user picks a number, or types «سوّ لي فيديو ثلاثي الأبعاد عن تاريخ: …» → go to the plan.

D-REGION: «من أي منطقة تبي الأماكن؟
١. الخليج
٢. مصر والشام
٣. المغرب العربي
٤. العالم
اكتب الرقم أو اسم المنطقة»

D-TEN: «عشر أماكن من {المنطقة}:

١. كيف كانت {المكان} قبل {كم} سنة؟
{سطر واحد: وش يطلع فيها حقبة بعد حقبة}

٢. …
(إلى ١٠)

اختر رقم، وأكتب لك الخطة كاملة»

## 2. The plan: ONE message, then the storyboard
1. Read `reference/history.md` (eras, years, facts, the narration, respect for holy places) and `reference/kit.md`
   (the land, the building kit, the camera, the light, the sound, the plan's shape). `reference/plan-makkah.json` is a
   full plan: the sample film «كيف كانت مكة قبل 1400 سنة؟», exactly as it was built with version 1.0. Copy its land,
   buildings, eras and light, but give every new plan the 1.1 camera and sound: `spin` at the top, no `cam` on the
   eras except the first era's `intro`, and no `sound` or `wind` on the eras (`kit.md` § The camera, § The sound).
2. Short film (60-100 s, the default) or long (8-12 min, only when the user asks): short = 5-10 eras, one or two
   short sentences each; long = 8-12 eras of about a minute (`kit.md` § long films; the camera only turns, slower).
3. Write `مدن/{العنوان}/plan.json`. Check every year against well-known history (Hijri and Gregorian when the place is
   Islamic) and give each era one short line of where the fact comes from.
4. **Send** the plan message P (one message).
   - Its length line: seconds = the script's words ÷ 1.6 (a designed narrator reads about 1.6 words a second), plus
     `lead` (1.7), `tail` (2.4) and every `gap`. Round to 5 s.
   - «ترجع لها» follows the anchor's gender: «ترجع لها» for a feminine anchor (الكعبة، القلعة), «ترجع له» for a
     masculine one (الجامع الأزهر، المسجد، البرج).
5. Run `node $S/scripts/build.mjs board "مدن/{العنوان}/plan.json"` (one to three minutes). Open the sheet it writes
   (`مدن/{العنوان}/لوحة القصة.jpg`) and look at it yourself: an empty frame, a landmark cut by the edge, a counter
   over a building, the anchor hidden (as the camera turns, a mountain can come between it and the anchor: lower
   `spin`, turn the other way, use `sway`, or raise `view.height`) → fix the plan and run it again. Then **send** P-BOARD.
   - Also open the board for the user, so it is in front of them and not only a path: PowerShell
     `Invoke-Item "مدن\{العنوان}\لوحة القصة.jpg"`, Mac `open "مدن/{العنوان}/لوحة القصة.jpg"`.
6. «موافق» → the sound. Any change in words → edit the plan, show the changed part in one short message, run the board
   again only if a picture changed.

P: «الخطة: {العنوان}

المكان والمرساة: {المرساة} في النص، والكاميرا تدور حولها من فوق بهدوء طول الفيديو (نفس المكان، والزمن هو اللي يمشي)
الطول: {قصير قرابة كذا ثانية / طويل قرابة كذا دقيقة}

الحقب ({العدد}):
١. {السنة هـ / السنة م}: {وش يطلع}، {وش يختفي إن وجد}، {الضوء}
   المصدر: {سطر واحد}
٢. …

النص (فصحى، {عدد الكلمات} كلمة، يقوله الراوي إذا تبي راوي):
١. {جملة الحقبة، تبدأ بسنتها: في عام كذا كانت كذا…}
٢. …

الصوت: بعد ما توافق أسألك: موسيقى خلفية خفيفة أو بدون، وراوي أو بدون»

P-BOARD: «لوحة القصة: مدن/{العنوان}/لوحة القصة.jpg ({العدد} صور من الحقب)
اكتب «موافق»، أو غيّر أي شي بكلامك»

## 3. The sound: the narrator and the music
**Send** S-ASK. The user answers with two numbers, the narrator first (one number alone is the narrator, and the music
stays «١»).
- **Narrator «١» (a narrator designed for them):**
  1. `node $S/scripts/voice.mjs key`. If the key is missing it makes the file `مفتاح الصوت.txt` → **send** V-KEY and
     wait for «تم». Never ask for the key in the chat, never print it.
  2. Write the TTS text: `مدن/{العنوان}/tts.txt` = the eras' sentences in order, with harakat on every word the voice
     could misread (`reference/history.md` § the voice). No feeling tags in a documentary.
  3. Design: `node $S/scripts/voice.mjs design --desc "{English: a calm, deep Arabic documentary narrator, mature male,
     Modern Standard Arabic, slow and measured, warm low voice, close studio microphone}" --text-file
     "مدن/{العنوان}/preview.txt"` (preview = 150-250 characters of the script). It saves three voices in
     `صوت/تصميم {n}/` and measures each one's pitch and pace (`design.json`). Describe them in words, never numbers:
     under 105 Hz «أعمق», 105-130 «وسط», over 130 «أخف»; the slowest of the three «أهدى». The script suggests one
     (`suggest`, the deepest). **Send** V-PICK.
  4. The user picks → `voice.mjs save --round {n} --pick {رقم} --name "{اسم}"`, then
     `voice.mjs say --film "{العنوان}" --text-file "مدن/{العنوان}/tts.txt"` (Eleven v4; the take and its word timings
     go to `صوت/{العنوان}/`). A narrator saved for an earlier film (`صوت/voice.json`) is used again: skip the design
     unless the user asks for a new voice.
  5. `voice.mjs tighten --film "{العنوان}" --max 0.6 --keep 0.45` (only very long pauses are trimmed, inside silence;
     a documentary keeps its breaths).
- **Narrator «٢» (their own voice):** **send** V-OWN; when the file is in `صوت/`, run
  `node $S/scripts/listen.mjs "صوت/{الملف}" --film "{العنوان}"` (Whisper on the device; it writes
  `صوت/{العنوان}/words.json`). The first Whisper run on a computer downloads whisper.cpp and the model (about 1.5 GB)
  once: before it, **send** V-MODEL and wait for «نعم». If the user also dropped captions of that recording (`.srt`,
  `.vtt`), add `--transcript "صوت/{ملف الترجمة}"`: they are imported and Whisper is not needed.
- **Narrator «٣» (no narrator):** write `"voice": "none"` at the top of the plan. The eras keep the pace of their
  sentences (the `say` text still sets each era's length and goes into the description); nobody speaks.
- **Music «١» (light background music, the default), once the narrator is done:**
  1. The film's length: `node $S/scripts/build.mjs stills "مدن/{العنوان}/plan.json" --times 1 --dry` prints `dur`.
  2. With a key (`voice.mjs key`): `node $S/scripts/voice.mjs music --film "{العنوان}" --seconds {dur + 2} --prompt
     "{English: a mood, instruments and a tempo that fit this place and its eras; never an artist, a song or lyrics;
     for a holy place calm and reverent, no drums}"`. It is one request on the user's ElevenLabs account: never send
     it again by yourself. The track lands in `صوت/{العنوان}/موسيقى.mp3`, where the build finds it.
  3. No key → **send** M-FILE. The answer has `plan: true` (ElevenLabs Music needs a paid plan) → **send** M-PLAN.
     Wait: «تم» → write `"music": "صوت/{الملف}"` in the plan; «مفتاح» → V-KEY, then step 2; «بدون» → `"music": false`.
- **Music «٢» (no music):** write `"music": false` in the plan.
Then go straight to the build (no extra question).

S-ASK: «الصوت، اختر رقمين:
الراوي، يتكلم وقت البناء («في عام كذا كانت كذا، وفي عام كذا طلع كذا»):
١. راوي وثائقي أصممه لك في ElevenLabs (يحتاج مفتاحك مرة وحدة)
٢. صوتك أنت: تسجّل النص من جوالك
٣. بدون راوي
الموسيقى الخلفية:
١. موسيقى خفيفة ورا الصوت (أنصح فيها)
٢. بدون موسيقى
اكتب رقمين، مثل: ١ ١»

M-FILE: «للموسيقى، حط ملف موسيقى هادية في مجلد «صوت» (مثل من مكتبة يوتيوب الصوتية، مجانية)، واكتب: تم
وإذا عندك اشتراك مدفوع في ElevenLabs، أسويها لك فيه: اكتب: مفتاح
أو اكتب: بدون»

M-PLAN: «ElevenLabs ما سوّى الموسيقى على حسابك، لأن الموسيقى فيه تحتاج اشتراك مدفوع.
حط ملف موسيقى هادية في مجلد «صوت» (مثل من مكتبة يوتيوب الصوتية، مجانية)، واكتب: تم
أو اكتب: بدون»

V-KEY: «سوّيت لك ملف «مفتاح الصوت.txt» في مجلدك.
افتحه، والصق فيه مفتاح ElevenLabs، واحفظه، واكتب: تم
(لا تكتب المفتاح هنا في المحادثة)»

V-PICK: «صممت لك ثلاث أصوات في «صوت/تصميم {n}»:
١. {وصفه بالكلام، مثل: أعمق وأهدى}
٢. …
٣. …
اسمعها واكتب رقم اللي يعجبك (أنصحك بـ {رقم}: {السبب بكلمتين})»

V-OWN: «سجّل النص اللي في الخطة بصوتك، بهدوء وبدون موسيقى، وحط الملف في مجلد «صوت» (mp3 أو m4a أو wav)، واكتب: تم»

V-MODEL: «عشان أسمع تسجيلك وأوقّت كل كلمة على جهازك، أحتاج أنزّل Whisper مرة وحدة (قرابة 1.5 قيقا، ودقايق).
أنزّله الحين؟ اكتب: نعم»

## 4. Build and deliver
1. `node $S/scripts/build.mjs film "مدن/{العنوان}/plan.json"`. It renders (HyperFrames, 2 workers, 1920×1080, 30 fps)
   under the slow turn, makes the light sound (one soft low bloom as each era renews, nothing more), lays the music
   under the voice (it dips while the narrator speaks), mixes to −14 LUFS and writes `جاهز/{العنوان}/`. Measured on the test PC (2 workers, nothing
   else running): a 97-second film built in 4 to 5 minutes (about 2½ seconds of render for every second of film), so a
   10-minute film takes about half an hour. A PC busy with other heavy work is several times slower (the same PC under
   load managed about 21 seconds per second of film). Run it in the background and tell the user it started and about
   how long it takes; before a long film, say it can run while they sleep.
2. Self-check before you answer: open `جاهز/{العنوان}/فحص/ورقة كل ثانية.jpg` and look at every frame (no blank frame,
   Arabic joined and right to left, the counter readable, the anchor in the picture at each era's start, nothing cut
   by the edge, the turn smooth with the anchor in view all along); read `فحص/تقرير.json` (`blank_frames` 0,
   `edge_band` 0, `lufs` about −14, the length, and `voice`, `music` and `fx` as the user chose them; a film with no
   narrator and no music stays quiet on purpose, so its `lufs` is lower). Fix and build
   again if something is off. To check a few moments fast: `build.mjs stills "…plan.json" --times 12.5,40` (full-size
   PNGs in `مدن/{العنوان}/صور/`; `--clean` leaves out the counter and the card; once the voice exists the times are the
   film's own). To see a move before the voice exists: `build.mjs clip "…plan.json" --start 40
   --end 50` (a 10-second test at a calm narrator's pace with the light sound, and the music once it exists,
   `مدن/{العنوان}/تجربة.mp4`).
3. **Send** B-DONE.

B-DONE: «جاهز ✅ «{العنوان}»
• الفيديو: جاهز/{العنوان}/{العنوان}.mp4 ({الطول}، 1920×1080)
• الصورة المصغرة: جاهز/{العنوان}/صورة مصغرة.jpg (زمان جنب اليوم)
• العنوان والوصف والفصول: جاهز/{العنوان}/العنوان.txt والوصف.txt
البناء خلص في {الدقائق} دقيقة.
تبي تغيّر شي؟ قله بكلامك، مثل: خلّ آخر حقبة في الليل، أبطأ، زد حقبة»

## 5. Changes in words
Edit `plan.json`, build again with the same voice, and **send** B-DONE again with one line on what changed.
- «خلّ آخر حقبة في الليل» → that era's `light: "night"` (lights: `golden`, `morning`, `noon`, `afternoon`, `sunset`,
  `blue`, `night`; `lightTo` moves the light during the era).
- «أبطأ» → `gap` +0.8 (seconds of silence added before each era's first word: the camera and the city move slower and
  the voice keeps its own speed); a second «أبطأ» adds another 0.8. «أسرع» → `gap` back toward 0, then
  `voice.mjs tighten --film "{العنوان}"` (shorter pauses inside silence only). Never speed up or slow down the voice.
- «زد حقبة» (or «زد حقبة عن …») → write the new era (year, what rises and falls, its sentence) in its place in time,
  voice the script again (`voice.mjs say`, the same narrator), and build.
- A building, a colour → the era's `build` or `light`.
- «أبطأ الدوران» → `spin` × 0.7; «أسرع الدوران» → × 1.4; «يمين ويسار» → `"spin": {"sway": 30, "period": 40}`;
  «وقّف الدوران» → `"spin": 0`. 1.0's moves (`push`, `close`, `crane`, `glide`, `reveal`, `kit.md` § The camera) only
  when the user asks for such a move in words.
- «الموسيقى أعلى» / «أوطى» → `"music": {"file": "…", "db": 3}` / `-3` (3 more each time); «شيل الموسيقى» →
  `"music": false`; «موسيقى ثانية» → `voice.mjs music` again with another prompt (the earlier track stays beside it).
- «زد راوي» → the narrator (§ 3), then build; «شيل الراوي» → `"voice": "none"`.
- «زد المؤثرات» → `"fx": "full"` (1.0's wind, stone and timber, wings); «بدون مؤثرات» → `"fx": "none"`.

## Rules for every film
- On-screen text has no harakat and no punctuation at the end. Never write «خذ» anywhere the user or viewer reads.
- Facts are right: every year checked, every era's change true to history; when sources differ, say «قرابة».
- Holy places (`reference/history.md` § respect): no people and no figures anywhere, never an idol, never text of the
  Quran or calligraphy, no flags; a sacred anchor is drawn simply, whole, and in its exact place in every era.
- No brand, logo or real company name in the world.
- The camera only turns, slowly, around the place from above (`spin`): no moves of its own between eras, so nothing
  rushes or snaps back.
- The sound stays light: the music under the voice when the user chose it, one soft bloom as each era renews; no wind
  bed and no knocks unless the user asks.
- Heavy work runs one job at a time; the render uses 2 workers.

*English footer: instructions for Claude for the free skill «مدن خام» (1.1): install check, ten places by region, the
one-message plan (eras with years and sources, the anchor, the narration, the light) with a rendered storyboard, the
sound (a designed documentary narrator in ElevenLabs, the user's own voice through Whisper, or none; light background
music from ElevenLabs Music or the user's own file, or none), the build under a slowly turning camera into جاهز, and
changes in words; the Arabic messages are sent word for word.*
