# EV Car Center — «قبل ما تبدّله» (Before you replace it)

56-second vertical (9:16, 30 fps) motion-graphics Reel for **EV Car Center**, a hybrid and EV specialist workshop in Al-Khalil (Hebron). The campaign is a paid Instagram and Facebook Reel whose call to action is **0594196538**.

## Deliverables

| File | What it is |
|---|---|
| `out/EVCarCenter_Reel56_1080x1920.mp4` | Social delivery: 1080×1920, 30 fps, H.264 High 4.1, AAC 256 kb/s 48 kHz, faststart, with the sound design. No narration. |
| `out/EVCarCenter_Reel56_master_1080x1920_30p.mov` | Master: H.264 at CRF 13 (visually lossless) with 24-bit PCM 48 kHz audio |
| `audio/ev_sfx_stereo48k.wav` | Separate sound-design stem: 56.0 s, about −22.7 LUFS, peaks −2 dBFS, so the voice-over sits on top |
| `audio/sfx_cues.txt` | Every sound event, with its time |
| `index.html` + `ad.js` | The editable source, and also a live player: scrub, play with sound |

Open `index.html` through any static server, for example `npx http-server .`, and use the scrub bar. Every frame is a pure function of time, so the preview and the rendered file match exactly.

## Shot list as built

| Time | Shot | On-screen copy |
|---|---|---|
| 00:00–06:00 | Extreme 3D macro of a rotating steel ball bearing. The **metal tick lands at 1.20 s**: rotation stutters and slows, and a lime glint catches the inner race. | «صوت بالجير؟» (on the tick) / «قبل ما تبدّله، **افحصه**» |
| 06:00–15:00 | Pull-back reveals the hybrid gearbox housing. The bearing slides forward along its own shaft axis while the housing stays put. Focus moves housing → bearing at 9.6 s. Then a frontal pull-back sets up the match cut. | «ممكن تكون» / «**بليّة** الجير» / «كيا نيرو وهيونداي أيونيك هايبرد» |
| 15:00–23:00 | **Match cut:** the round gearbox housing becomes the round face of the real gearbox in the workshop photo, same screen position and size. Pull back, then a restrained push. The technician is untouched. | «بنفحص الجير» / «وبنحدّد **مصدر الصوت**» (timed to the push landing on the unit) |
| 23:00–33:00 | Three-quarter 3D view of the HV pack, laid out after the supplied battery photo (modules, central junction box, orange HV cables). A narrow inspection light and lime line travel along it one section at a time. No readings or percentages. | «فحص البطارية» / «**وتشخيص أعطالها**» |
| 33:00–42:00 | Starts close on the battery in the supplied photo and pulls back to reveal the white car beside it. | «ناوي تشتري» / «هايبرد أو كهربا؟» → «افحص بطاريتها **قبل الشراء**» |
| 42:00–49:00 | Real workshop signage photo; the camera eases to a full stop. | **EV** Car Center / «صيانة سيارات الهايبرد والكهرباء» / «بإدارة المهندس وسيم الجعبري» |
| 49:00–56:00 | Lime arc sweeps and resolves into the ring of the EV logo on deep blue. The card is complete at **51.0 s** and holds perfectly still to 56.0 s, with a soft metallic click at 51.0. | «اتصل واحجز موعد فحص» / **0594196538**, the largest element, drawn as a separate left-to-right text layer |

All text stays inside the Reels safe area (x 90–990, y 250–1540). Arabic is drawn as whole words and lines with a reading-direction wipe, so letters never come apart. Fonts are Lalezar for headlines, Alexandria for secondary lines and Montserrat for Latin and the phone number, all under the SIL Open Font License.

## Voice-over: cue sheet for the edit

The voice-over was **not** recorded here: no Palestinian-Arabic voice was available to this build (see the hand-off notes). Below is the script with in-points that match the picture. Total read is about 51–54 s, delivered dry.

| In | Line | Picture |
|---|---|---|
| 00:00.1 | سامع هالصوت؟ — *(pause: the tick lands at 01.20)* | macro bearing |
| 01.7 | إذا طالع من الجير، مش معناته إنك لازم تغيّر الجير كلّه. | headline holding |
| 06.3 | بكيا نيرو وهيونداي أيونيك هايبرد، أوقات بتكون المشكلة من **بليّة صغيرة** جوّا الجير. | reveal; «بليّة» on screen at 9.85 |
| 11.6 | بإي ڤي كار سنتر، بنفحص وبنحدّد من وين جاي الصوت. | pull-back into the match cut |
| 15.6 | وإذا العطل من البليّة، ممكن نوفر عليك تبديل الجير كامل. | workshop |
| 23.3 | وبالنسبة للبطارية، بنفحصها وبنشخّص أعطالها، وبنشرحلك شو لقينا وشو بتحتاج سيارتك. | battery scan |
| 33.4 | *(fresh thought)* وناوي تشتري هايبرد أو كهربا مستعملة؟ قبل ما تدفع، خلّينا نفحص بطاريتها، عشان تعرف حالتها وإنت بتقرّر. | car + battery |
| 42.4 | إي ڤي كار سنتر، بإدارة المهندس وسيم الجعبري. اختصاصنا صيانة سيارات الهايبرد والكهربا. | workshop signage |
| 49.4 | *(clear, unhurried)* اتصل فينا عالرقم الظاهر عالشاشة، واحجز موعد فحص لسيارتك. | end card; finish by about 54.0 |

Pronunciation: EV Car Center = «إي ڤي كار سِنتر». When mixing, put the voice-over at about −16 LUFS over the SFX stem as it is. The stem is already ducked into the gaps.

## Re-render or export

```bash
npm i playwright            # or use a global Playwright with Chromium
python3 -m pip install numpy scipy
python3 tools/sfx.py 14                      # rebuild audio/ev_sfx_stereo48k.wav (+14 dB make-up gain)
node tools/render.mjs --workers 3            # 1080×1920 master .mov + social .mp4 into out/
node tools/render.mjs --scale 2 --workers 3  # 2160×3840 master (3D and type are resolution-independent)
node tools/stills.mjs /tmp/stills 1.2 9.9 15 51   # single frames for checking
```

After a `--scale 2` run, the master is written as `out/EVCarCenter_Reel56_master_2160x3840_30p.mov`, and the social MP4 is downscaled from it with Lanczos.

**Note on 4K:** the 3D shots, typography, logo and end card render natively at 2160×3840. The three photo plates come from phone screenshots about 1180 px wide, so in a 4K master those shots carry no more detail than in 1080p. That's why the default master is 1080×1920.

## Sources

- `assets/src/*.png`: crops from the supplied EV Car Center screenshots, with all Facebook/WhatsApp UI, status bars and notifications removed. They are graded slightly cooler and feathered into the blue; the technician's appearance is not altered.
- `assets/logo_ev.png`: the supplied lime EV-plug logo, keyed off its blue background and edge-cleaned at 4×.
- The red AUTOSERVICE poster grid was used only for art direction. None of its branding, numbers or imagery appears in the ad.
- 3D: three.js r170 (MIT), `vendor/`.
