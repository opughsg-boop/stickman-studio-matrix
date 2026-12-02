# History: eras, years, facts, the narration, the voice, respect

## Years
- Each era has `m` (the Gregorian year) and, when the place's story is Islamic, `h` (the Hijri year). The counter shows
  the Hijri year large and the Gregorian small; with no `h` it shows the Gregorian alone (a negative `m` is shown as
  «قبل الميلاد»). `hLabel` / `mLabel` replace the numbers when a year is a span («القرن الثالث»).
- Hijri to Gregorian: m ≈ h × 0.97 + 622. A Hijri year spans two Gregorian years: use the year the sources give for
  the event, never the formula alone.
- The first era is a time the sources describe. Never draw what no source says.
- When sources differ, take the common year, give the range in the plan's source line, and say «قرابة» in the
  narration.

## Eras: how many, what changes
- Short film (60-100 s): 5-10 eras, one or two short sentences each. Long film (8-12 min): 8-12 eras of about a
  minute, each with 3-5 camera beats (`kit.md` § long films).
- Every era changes something the eye sees from the anchor view: a wall, an arcade, domes, a new district, a road, a
  tower, the night. Two eras with the same change in a row are one era.
- What goes: `remove` (it sinks into the ground with dust) or `clear: true` on the new building (the houses under it
  go). Replaced things always sink before the new ones finish rising.
- The light moves with time: early eras golden or morning, the middle at noon or afternoon, the last ones sunset,
  blue hour, then night with lit windows. One look per film, never a random mix.

## Sources (one line per era in the plan message)
Name a known book, traveller or body, not a web page: «أخبار مكة للأزرقي»، «تاريخ الطبري»، «رحلة ابن جبير»،
«رحلة ابن بطوطة»، «صور الحرم في القرن التاسع عشر»، «الهيئة العامة للعناية بشؤون المسجد الحرام والمسجد النبوي»،
«موسوعة بريتانيكا»، «سجل اليونسكو للتراث العالمي»، the city's own well-known history. If you are not sure of a fact,
leave it out of the film.

## The narration (فصحى)
- Short film: 150-200 words in all (the voice reads about two words a second with its breaths). Long film:
  1,200-1,600.
- One or two short sentences per era. Start each with its year, the year the counter shows: «في عام ستمئة وثلاثين
  للميلاد،…»، «وفي السنة السابعة عشرة للهجرة،…» (an era of many years: «وفي العصر العباسي، سنة…»). Then say what was
  there and what rises or falls, plainly: «في عام كذا كانت كذا، وفي عام كذا طلع كذا». No era without its year.
- With no narrator (`"voice": "none"`) the sentences are still written: they set each era's length and go into the
  description.
- The first sentence is the hook and names the gap of time: «قبل ألف وأربعمئة سنة، كانت مكة واديا ضيقا بين الجبال.»
- The last era is today, short, and ends quietly (no question, no call to subscribe).
- No opinions, no «أعظم» or «أجمل» beyond the record, never «خذ». The Prophet is named with respect: «النبيّ صلى الله
  عليه وسلم» in the voice text; on screen write «العهد النبوي» (the ﷺ glyph is drawn as calligraphy, which the screen
  never shows); the YouTube description may use ﷺ.

## The voice text (`tts.txt`, read by Eleven v4)
- v4 reads what it sees: write the harakat on every name, place and word that could be read two ways:
  «عُمَرُ بنُ الخَطّاب»، «عُثمانُ بنُ عَفّان»، «عَبدُ اللهِ بنُ الزُّبَيْر»، «المَهْدِيّ العَبّاسِيّ»، «الأَرْوِقَة»،
  «المَطاف»، «وَسَّعَهُ»، «صَحْن».
- Passive verbs always vowelled: «بُنِيَ»، «هُدِمَ»، «وُسِّعَ»، «رُفِعَ». Past verbs ending in ت vowelled by person:
  «ارْتَفَعَتْ»، «امْتَدَّتْ»، «بُنِيَتْ».
- Numbers as words: «سَبْعَ عَشْرَةَ»، «أَلْفٍ وأَرْبَعِمِئَةِ سَنَة».
- No «…» (v4 stops on it), no line breaks inside a sentence, no feeling tags in a documentary.
- On screen (the counter, the era cards, the title): no harakat and no punctuation at the end.

## Respect (holy places and the sacred)
- No people and no figures anywhere, in any film. A crowd is abstract: tiny particles. At the Kaaba the tawaf is a slow
  swirl of tiny white particles, only from the 1950s on.
- Never an idol, a statue, a picture of a prophet or a companion.
- Never text of the Quran, never calligraphy on a building or on the screen, no flags of any country.
- A sacred anchor (the Kaaba, a mosque, a shrine) is drawn simply, whole, and in its exact place in every era: never
  cut by the frame's edge in the anchor view, never under the year counter, nothing on it moves.
- The Kaaba: black, the gold band at about two thirds of its height, the door on the face toward the Mas'a, the Hijr's
  low half circle on the north side, its real proportions (about 13 m high, 11 × 13 m), on a low marble base.
- Makkah: nothing before the year 8 هـ / 630 م is drawn (the film starts after the idols were removed); the pigeons are
  welcome (a flock that circles and lands). The first era is Quraysh's town, not an empty valley: low mud-brick houses
  hugging a small open court round the Kaaba, the larger Dar al-Nadwa to the north, alleys, a few palms, and no mosque
  wall (Umar's wall comes in 17 هـ). The film may open on the bare valley for a second while the houses rise, and the
  counter lands on 8 هـ once the town is up (`counterAt`).
- Wars, fires and floods are told by what changed (a wall rebuilt, a roof renewed), never drawn as fighting or ruin.
  A place in a war today: end at a calm era, no sides, no flags.

## Example: the ten eras of Makkah (the sample film, `plan-makkah.json`)
8 هـ / 630 م the town around the Kaaba · 17 هـ / 638 م Umar's first low wall · 26 هـ / 646 م Uthman's covered arcades ·
65 هـ / 684 م Ibn al-Zubair · 167 هـ / 784 م al-Mahdi's great court · 984 هـ / 1576 م the Ottoman domes ·
1375 هـ / 1955 م the first Saudi expansion · 1409 هـ / 1988 م King Fahd's expansion · 1433 هـ / 2012 م the clock tower and
King Abdullah's expansion · 1448 هـ / 2026 م today at night.

*English footer: the history rules of «مدن خام»: years (Hijri and Gregorian), how many eras and what each changes,
sources, the فصحى narration, the voice text for Eleven v4 (harakat, passive and past verbs, numbers as words), the
respect rules for holy places, and the ten eras of the Makkah sample.*
