---
name: khaam-whatif
description: «ماذا لو خام» makes a «ماذا لو…؟» story film (a 2D cartoon in code: the hero «أنت» in a red hoodie, a rule that changes the world, beats that climb to a price and a twist, a narrator in the user's dialect telling it in the second person, captions word by word, light music), 16:9, short (1-3 min) or long (8-12 min), drawn and animated in code and rendered by HyperFrames, no video generator. Use it when the user types «ثبّت المهارة» with this skill's zip, «سوّ لي فيديو ماذا لو: …», «أعطني عشر أفكار», or asks to change such a film in words («خلّ المطر أخف», «أبطأ شوي», «خلّ البطل يلبس هودي أخضر», «زد مشهد»).
---

# «ماذا لو خام»

The user is an Arab creator, often new to code. Talk in Gulf Arabic, short, one step at a time. Every message the user
reads is Arabic. Once the user has chosen the film's dialect, everything of the film is in it: the title, the plan's
beat lines in P, every `say`, the signs and the chapters (the messages below stay as written). The messages below marked **send** are sent word for word: fill only the `{…}` parts. Do the work
yourself (files, commands, checks); the user only types the short replies shown here.

Paths: the skill lives in `.claude/skills/khaam-whatif/` inside the user's folder (`$S` below). Run every script from
the user's folder. The user's folder holds `قصص/` (one folder per film: its plan and storyboard), `جاهز/` (finished
films), and later `صوت/` (the narrator, each film's take and its music).

## 0. Install («ثبّت المهارة»)
1. Find the zip: the file the user dropped (its path is in the message), else `khaam-whatif.zip` in the folder or in
   Downloads.
2. Unzip it so that `.claude/skills/khaam-whatif/SKILL.md` exists in the user's folder (Windows: PowerShell
   `$ProgressPreference = 'SilentlyContinue'; Expand-Archive -Force "<zip>" ".claude\skills"`, the first part stops a
   red progress error that means nothing; Mac: `unzip -o "<zip>" -d .claude/skills`). The zip holds one folder,
   `khaam-whatif/`.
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
• قصص: خطة كل فيديو ولوحته
• جاهز: الفيديوهات الجاهزة

ابدأ بوحدة من ثنتين:
• سوّ لي فيديو ماذا لو: [سؤالك]
• أعطني عشر أفكار»

## 1. The idea, the dialect, the length
- «أعطني عشر أفكار» → write ten ideas by `reference/story.md` § ideas and **send** D-TEN.
- The user picks a number, or types «سوّ لي فيديو ماذا لو: …» → **send** D-ASK (skip it when the message already names
  the dialect and the length). Then the plan.
- A question that touches politics, religion, a real person, romance or blood: do not refuse and do not lecture. Keep
  its wish and move it quietly into a safe world (`story.md` § steer), and say the new title in the plan.

D-TEN: «عشر أفكار:

١. {ماذا لو …؟}
القاعدة: {سطر واحد}
أكبر لحظة: {سطر واحد}

٢. …
(إلى ١٠)

اختر رقم، أو اكتب سؤالك أنت»

D-ASK: «قبل الخطة، سؤالين:
اللهجة:
١. سعودي أو خليجي
٢. مصري
٣. شامي
٤. مغربي
٥. فصحى
الطول:
١. قصير (دقيقة إلى ثلاث)
٢. طويل (٨ إلى ١٢ دقيقة)
اكتب رقمين، أو بكلامك، مثل: سعودي، قصير»

## 2. The plan: ONE message, then the storyboard
1. Read `reference/story.md` (the beat map, the rule, the narrator's voice in each dialect, respect) and
   `reference/kit.md` (the plan's shape: scenes, shots, actors, props, events on words, the camera, the freeze, sound).
   `reference/plan-example.json` is a whole plan: the sample film «ماذا لو قدرت توقّف الوقت؟» exactly as it was built.
2. Short (the default): 7-8 beats, 220-300 words, 1.5-2.5 minutes. Long (only when asked): a beat every 30-45 seconds,
   1,100-1,500 words, with bigger tests, a low point and «وبالواقع…» facts (`story.md` § long).
3. Write `قصص/{العنوان}/plan.json`. The `say` of each shot is the narrator's text in the chosen dialect, second person,
   present tense, no harakat (harakat go only in the voice's text, § 3). Give the chapters viewer's names (`chapter`,
   `kit.md`) and the shops their signs in that dialect (`signs`). A story that is not about time: `kit.md` § Powers
   other than time and `reference/plan-example-light.json`.
4. Run `node $S/scripts/build.mjs time "قصص/{العنوان}/plan.json"` (no render): it prints the length at about 2.2 words a
   second with the plan's holds. **Send** the plan message P (one message).
5. Run `node $S/scripts/build.mjs board "قصص/{العنوان}/plan.json"` (one to three minutes). Open the sheet it writes
   (`قصص/{العنوان}/لوحة القصة.jpg`) and look at it yourself: an empty or cut frame, a face hidden by a prop, the
   hero too small, a frozen person who reads as fallen, Arabic broken or left to right → fix the plan and run it
   again. A fix that changed words the user already read in P goes in P-BOARD's «غيّرت» line. Then **send** P-BOARD and open the sheet for the user (PowerShell `Invoke-Item "قصص\{العنوان}\لوحة القصة.jpg"`,
   Mac `open "قصص/{العنوان}/لوحة القصة.jpg"`).
6. «موافق» → the sound. Any change in words → edit the plan, show the changed part in one short message, run the board
   again only if a picture changed.

P: «الخطة: {العنوان}

القاعدة: {سطر واحد}
اللهجة: {اللهجة} · الطول: {قصير قرابة كذا دقيقة / طويل قرابة كذا دقيقة}

المراحل ({العدد}):
١. {اسم المرحلة}: {وش يصير، سطر واحد}
٢. …

الشخصيات: أنت (هودي {اللون})، {الباقين}
الأماكن: {الأماكن}

النص ({عدد الكلمات} كلمة، يحكيه الراوي):
١. {جمل المرحلة}
٢. …

بعدها أرسم لك لوحة القصة، وبعد ما توافق أسألك عن الراوي والموسيقى»

P-BOARD: «لوحة القصة: قصص/{العنوان}/لوحة القصة.jpg (الشخصيات، الأماكن، وصورة لكل مرحلة)
{غيّرت بعد اللوحة: «الكلام القديم» صار «الجديد»  (هذا السطر بس إذا تغيّر شي من النص اللي قريته)}
اكتب «موافق»، أو غيّر أي شي بكلامك»

## 3. The sound: the narrator and the music
The narrator is not optional: the story is told by a voice. Effects are never asked about (§ 4 puts in a few).
**Send** S-ASK. The user answers with two numbers, the narrator first (one number alone is the narrator, and the music
stays «١»).
- **Narrator «١» (designed for them):**
  1. `node $S/scripts/voice.mjs key`. If the key is missing it makes the file `مفتاح الصوت.txt` → **send** V-KEY and
     wait for «تم». Never ask for the key in the chat, never print it.
  2. Write the voice's text: `قصص/{العنوان}/tts.txt` = every shot's `say` in order, each shot on its own line, with
     harakat only on the words the voice could misread (`story.md` § the voice), and at most one or two feeling tags
     in the whole film (`[whispers]`, `[laughs]`). Never a word the plan does not have.
  3. Design: `node $S/scripts/voice.mjs design --desc "{English: a young male storyteller, {dialect} Arabic, warm and
     lively, close microphone, natural pace, ...}" --text-file "قصص/{العنوان}/preview.txt"` (preview = 150-300
     characters of the film's own text, in its dialect). It saves three voices in `صوت/تصميم {n}/` and measures each
     one's pitch and pace. Describe them in words, never numbers: under 110 Hz «أعمق», 110-140 «وسط», over 140 «أخف»;
     the slowest «أهدى». It suggests one (`suggest`: a male pitch, a pace near 2.2 words a second). **Send** V-PICK.
  4. The user picks → `voice.mjs save --round {n} --pick {رقم} --name "{اسم}"`, then
     `voice.mjs say --film "{العنوان}" --text-file "قصص/{العنوان}/tts.txt"` (Eleven v4; the take and its word timings
     go to `صوت/{العنوان}/`). A narrator saved for an earlier film (`صوت/voice.json`) is used again: skip the design
     unless the user asks for a new voice. Listen to the numbers it prints: `wps` between 2.0 and 2.6; slower → `voice.mjs
     tighten --film "{العنوان}"` (shorter pauses inside silence only, the voice keeps its speed).
- **Narrator «٢» (their own voice):** **send** V-OWN; when the file is in `صوت/`, run
  `node $S/scripts/listen.mjs "صوت/{الملف}" --film "{العنوان}"` (Whisper on the device). The first Whisper run on a
  computer downloads whisper.cpp and the model (about 1.5 GB) once: before it, **send** V-MODEL and wait for «نعم».
  Captions of that recording (`.srt`, `.vtt`) → add `--transcript "صوت/{ملف الترجمة}"`: imported, no Whisper.
- **Music «١» (light, the default), once the voice is done:**
  1. The film's length: `node $S/scripts/build.mjs time "قصص/{العنوان}/plan.json"` (with the voice: its real length).
  2. With a key: `node $S/scripts/voice.mjs music --film "{العنوان}" --seconds {الطول + 2} --prompt "{English: light,
     a mood that fits the story, instruments and a tempo; never an artist, a song or lyrics; no drums under words}"`.
     One request on the user's account: never send it again by yourself. It lands in `صوت/{العنوان}/موسيقى.mp3`.
  3. No key → **send** M-FILE. The answer has `plan: true` (ElevenLabs Music needs a paid plan) → **send** M-PLAN.
     «تم» → `"music": "صوت/{الملف}"` in the plan; «مفتاح» → V-KEY, then step 2; «بدون» → `"music": false`.
- **Music «٢» (none):** `"music": false` in the plan.
Then go straight to the build (no extra question).

S-ASK: «الصوت، اختر رقمين:
الراوي، يحكي القصة لك («أنت تمشي…»):
١. راوي أصممه لك في ElevenLabs يحكي {بالسعودي / بالمصري / بالشامي / بالمغربي / بالفصحى} (يحتاج مفتاحك مرة وحدة)
٢. صوتك أنت: تسجّل النص من جوالك
الموسيقى:
١. موسيقى خفيفة ورا الصوت (أنصح فيها)
٢. بدون موسيقى
اكتب رقمين، مثل: ١ ١»

V-KEY: «سوّيت لك ملف «مفتاح الصوت.txt» في مجلدك.
افتحه، والصق فيه مفتاح ElevenLabs، واحفظه، واكتب: تم
(لا تكتب المفتاح هنا في المحادثة)»

V-PICK: «صممت لك ثلاث أصوات في «صوت/تصميم {n}»:
١. {وصفه بالكلام، مثل: أخف وأسرع}
٢. …
٣. …
اسمعها واكتب رقم اللي يعجبك (أنصحك بـ {رقم}: {السبب بكلمتين})»

V-OWN: «سجّل النص اللي في الخطة بصوتك، بهدوء وبدون موسيقى، وحط الملف في مجلد «صوت» (mp3 أو m4a أو wav)، واكتب: تم»

V-MODEL: «عشان أسمع تسجيلك وأوقّت كل كلمة على جهازك، أحتاج أنزّل Whisper مرة وحدة (قرابة 1.5 قيقا، ودقايق).
أنزّله الحين؟ اكتب: نعم»

M-FILE: «للموسيقى، حط ملف موسيقى خفيفة في مجلد «صوت» (مثل من مكتبة يوتيوب الصوتية، مجانية)، واكتب: تم
وإذا عندك اشتراك مدفوع في ElevenLabs، أسويها لك فيه: اكتب: مفتاح
أو اكتب: بدون»

M-PLAN: «ElevenLabs ما سوّى الموسيقى على حسابك، لأن الموسيقى فيه تحتاج اشتراك مدفوع.
حط ملف موسيقى خفيفة في مجلد «صوت» (مثل من مكتبة يوتيوب الصوتية، مجانية)، واكتب: تم
أو اكتب: بدون»

## 4. Build and deliver
1. **Send** B-START, then run `node $S/scripts/build.mjs film "قصص/{العنوان}/plan.json"` in the background. It times
   every word on the voice's own envelope, puts each event on its word (a hit about 70 ms before it), renders 1920×1080
   at 30 fps (HyperFrames, one worker), adds a few scene sounds (a clap, rain stopping and coming back, a thing landing)
   and keeps every one out of the words, lays the music about 15 dB under the voice (muffled while time stands still,
   never dropping out), mixes to −14 LUFS, and writes `جاهز/{العنوان}/`: the MP4, `صورة مصغرة.jpg` (drawn from a
   2560×1440 render with 2-3 huge words), `العنوان.txt`, `الوصف.txt` (chapters from the plan's `chapter` names), `سؤال التعليقات.txt`
   (the question to pin) and `فحص/`.
   Build time, measured on the test PC (one worker, other renders running beside it): about 1.6-1.8 seconds of render
   for each second of film, plus about a minute for the sound, the thumbnail and the checks: a 2-minute film in about
   5 minutes, a 10-minute film in about 20 minutes (a slower computer takes up to twice that). Run it in the background,
   say about how long it takes, and before a long film say it can run while they sleep. One worker streams the frames
   into the encoder and needs little disk (about 1.5 MB a second of film, and some room); `--workers 2` keeps every
   frame on disk (about 35 MB a second) and is not faster on most computers: the build drops to one worker by itself
   when the disk is short, and again if two workers fail (a `warn` line: nothing to tell the user).
   A build that stops prints `ok: false` and an `error`. Fix what you can yourself (a plan mistake, a word that is not
   in the text) and build again; `disk_full` (the disk is too full even for one worker), no internet, or a missing key
   needs the user: **send** B-FAIL. Never show the English error.
2. Self-check before you answer: open `جاهز/{العنوان}/فحص/ورقة كل ثانية.jpg` and look at every frame (no blank frame,
   Arabic joined and right to left, captions inside their box, the hero's face readable, no frozen person who reads as
   fallen, edges covered); read `فحص/تقرير.json` (`blank_frames` 0, `bare_edges` 0, `edge_band` 0, `lufs` about −14,
   `effects_in_words` 0). Fix and build again if something is off. A few moments fast: `build.mjs stills "…plan.json"
   --times 12.5,40` (full-size PNGs in `جاهز/{العنوان}/صور/`). A piece only: `build.mjs film "…plan.json" --from 30
   --to 45` (a test MP4 of that span with its sound).
3. **Send** B-DONE.

B-START: «بديت أبني الفيديو ⏳ ياخذ قرابة {المدة، مثل: ٥ دقايق، ٢٠ دقيقة}، وأعلمك أول ما يخلص»

B-FAIL: «وقف البناء ⚠️ {السبب بسطر، مثل: المساحة في جهازك ما تكفي، الفيديو يحتاج قرابة {كم} قيقا فاضية}
{وش يسوي بسطر، مثل: فضّ مساحة (الملفات الكبيرة اللي ما تحتاجها، وسلة المحذوفات)} واكتب: كمّل»

B-DONE: «جاهز ✅ «{العنوان}»
• الفيديو: جاهز/{العنوان}/{العنوان}.mp4 ({الطول}، 1920×1080)
• الصورة المصغرة: جاهز/{العنوان}/صورة مصغرة.jpg
• العنوان والوصف والفصول: العنوان.txt والوصف.txt
• سؤال تثبّته في التعليقات: سؤال التعليقات.txt
البناء خلص في {المدة، مثل: ٥ دقايق}
تبي تغيّر شي؟ قله بكلامك، مثل: خلّ المطر أخف، أبطأ شوي، خلّ البطل يلبس هودي أخضر، زد مشهد»

## 5. Changes in words
Edit `plan.json`, build again with the same voice, and **send** B-DONE again with one line on what changed.
- «خلّ المطر أخف» → the scene's `rain` × 0.5 (`1` is the default rain, `0.3` a drizzle, `1.6` a storm); «أقوى» → × 1.6.
- «أبطأ شوي» → `hold` +0.5 after the shots with a big moment (a freeze, a fall, a reveal); a second time → +0.5 on every
  shot. Silence is added between sentences; the voice is never slowed down or sped up. «أسرع» → holds back toward 0,
  then `voice.mjs tighten --film "{العنوان}" --faster`.
- «خلّ البطل يلبس هودي أخضر» → `"hero": {"hoodie": "#3E9B5A"}` (أحمر `#D8413A`، أزرق `#3D6FB8`، أصفر `#F2B632`،
  أسود `#2E2C33`، رمادي `#8A8F98`، بنفسجي `#7A4FA8`، برتقالي `#E8772E`). Glasses → `"glasses": true`; a cap →
  `"cap": "#2E2C33"`; the hood up → `"hood": "up"`.
- «زد مشهد» (or «زد مشهد عن …») → write the shot (its place, its text in the same dialect, its events) where it fits
  the beat map, voice the whole text again (`voice.mjs say`, the same narrator), and build.
- «شيل الكابشن» → `"captions": false`. «الموسيقى أعلى» / «أوطى» → `"musicDb": 3` / `-3` (3 more each time);
  «شيل الموسيقى» → `"music": false`.
- A place, a time of day, a colour, a person → the scene's `place`, `time`, the cast's look (`kit.md`).

## Rules for every film
- The hero is «أنت»: one flat outlined figure in a hoodie that anyone in any Arab country can see himself in; no
  national dress, no ghutra and no beard on him. His face acts: eyes, brows and a mouth that change with the feeling.
- Respect (`story.md` § respect): with a power over others he never touches a stranger, never takes anything, never
  cheats; a mother in an abaya and headscarf; no mosque, flag, verse, symbol or animal inside a home; a frozen person
  stands or sits, never lies as if fallen; no real people, no politics, no religion as a subject, no romance, no blood.
- On-screen text has no harakat and no punctuation. Never write «خذ» anywhere the user or viewer reads.
- Each event lands on its spoken word. No effect starts inside a word. No whoosh on cuts, no ticking under speech.
- The camera per shot: it follows, pushes slowly, pans, or the film cuts; eased, never out and back, never a speed ramp;
  every layer covers the frame.
- Heavy work runs one job at a time; the render uses one worker (two only when the user asks and the disk has room).

*English footer: instructions for Claude for the free skill «ماذا لو خام» (1.1): install check, ten ideas, the dialect
and the length, the one-message plan (the rule, beats on the market map, cast, places, the narrator's full text in the
user's dialect) with a rendered storyboard, the sound (a designed narrator in ElevenLabs or the user's own voice through
Whisper; light music from ElevenLabs Music or the user's file, or none), the build into جاهز with a drawn thumbnail,
chapters and a pinned question, and changes in words; the Arabic messages are sent word for word.*
