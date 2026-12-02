spice: 4

# BRIEF: AI: Hero or Heartbreak? (Baraza 3)

## Direction (pick + why, for master to overrule)
- Master (2026-12-02): "no country theme, go for education". Re-dealt.
- **Pick: BOLD "The Exercise Book"** + grafted WILD closing "The Circle of Desks" (design/CONCEPTS.md).
- Why: the talk's sharpest worry is AI writing pupils' work; an exercise book is the one object every person in the hall knows, and the group's name, Baraza (a council in a circle), becomes the closing reveal.
- Rejected: SAFE (v1 glass cards + orb) and the earlier "Thousand Hills" (master: not country-related).
- Dealt direction 1 adjusted: midnight base kept for the room; type Bricolage Grotesque + Instrument Sans, plus Instrument Serif italic (human voice), Kalam (pupil handwriting), JetBrains Mono (machine voice).

## Business (step 1)
- What: a 20-25 minute school talk (Baraza 3) answering "AI: hero or heartbreak?", presented live from a borrowed laptop over HDMI on a big screen. Made as an exemplary student piece for the design teacher (master).
- Audience: pupils and teachers in a hall; read from 5-20 m away. Device: a 1080p projector, keyboard or clicker.
- Main action: the presenter advances beats; at two gates they hold to flip the world.
- Real material: the group's original deck text (DAHb7rY-QwM), the verified sources below. No photos supplied: the world is generated in code.

## References (step 2)
- why.zero.university: hold gates; dream scene flips to red heartbreak; counter that reacts (XP); persistent ruler; serif words blur in from depth; camera never cuts.
- Walton "Where Opportunity Takes Root" (SOTD 11-28): numbered chapters pairing a place with one headline statistic.
- Huxley Saga (SOTD 11-26): the site is a world you enter (we keep a no-WebGL fallback so the talk never dies).
- RISKS.md anti-references: glowing brain/orb, stock robot, neon grid. v1's grid floor and orb are dropped.
- Structure: shape-guard dealt `deck-stepper` (never used). The long-scroll baseline trial is waived: a live talk driven by a clicker must be one beat at a time (client-fit is off: not a client site).

## Tokens
- Room `#0b0d12`, ink on dark `#eef3f8`, dim `#8b97a8`.
- Paper `#f4efe3`, ruled lines `#9db8d8`, margin line `#d98a8a`, graphite `#2b2d33`, desk wood `#6b4a32` / `#3e2a1d`, lamp warm `#ffd9a0`.
- AI cursor / hero accent `#2fd8ff` (highlighter cyan); heartbreak ink `#e2231a`, glow `#ff5a3d`; action (hold ring) `#2fd8ff` in Act I, `#ff5a3d` in Act II.
- Type: Bricolage Grotesque 800 (display, extreme sizes) · Instrument Serif italic (human voice) · Instrument Sans (text) · Kalam (handwriting on the pages) · JetBrains Mono (AI / HUD).
- Radius 14 px panels, 999 px pills. One shadow-casting light: the desk lamp.

## Page plan (one page, beats; signature = `the-ink-flood`)
00 Gate "Hold to open the book": dark room, lamp off. Hold → lamp clicks on, book opens.
01 Title, handwritten on the first spread + display type over it.
02 Hook "Who used AI this week?": the phone on the desk lights up.
03 Act I hero: page turn; four doodles drawn live (heart/health, lightbulb/learning, leaf/farming, globe/information), the cursor highlights them cyan.
04 Local hero: page shows a hand-drawn leaf with a spot the cursor circles + the Rwanda farming/health facts (kept as content, not as theme).
05 Gate "Hold to see the other side" → **the Ink Flood** (`data-signature="the-ink-flood"`): every handwritten word is retyped in red mono except one, "think", which the ink cannot rewrite (swap-test sharpen note).
06 "But," five harms written as typed red lines striking through the handwriting.
07 Energy: a hand-drawn bar chart the red ink pushes upward, 415 → 945 TWh count-up.
08 The false headline: the phone shows the notification, its glass cracks, FALSE stamp.
09 The Circle of Desks: camera lifts, ring of desks labelled Government, School, Teachers, Parents, YOU (the empty desk with the book), UNESCO line.
10 Gate "Hold to decide" → the book splits down the spine: left handwriting, right type. "Both." + pledge signed by hand.
11 Sources + thank you + questions.

## Motion plan
- One continuous camera flight (spline through beat keyframes), 1.8-2.4 s expo in-out; never a cut.
- Words blur in from depth, 40 ms stagger; exits lift and fade 400 ms.
- Pointer: spring camera sway; page corner lifts toward the pointer.
- HUD: act ruler at the top, TRUST meter top right (rises in Act I, crashes in Act II, ends 50 "in your hands"), beat counter, progress.
- Reduced motion: crossfades only, no blur, the flip is a 400 ms crossfade. Loop pauses when hidden. Fallback poster stills if WebGL fails.

## Content inventory (all facts sourced)
- IEA 2025: data centres ~415 TWh in 2024, ~945 TWh by 2030 base case.
- FAO: Smart Farming for Resilience (RAB, GIZ) uses AI + satellite images for early plant-disease detection.
- MathWorks story: University of Rwanda sensors flag maize disease before symptoms.
- PATH 2025: trial testing generative AI support for Rwanda's community health workers.
- Apple Intelligence false BBC summary (Dec 2024), news summaries paused (Jan 2025): MacRumors, Mediaite.
- UNESCO 2023 guidance: human-centred AI in education (UN News).

## To confirm
- Nothing blocking. Presenter laptop needs internet only for fonts (three.js vendored locally).
