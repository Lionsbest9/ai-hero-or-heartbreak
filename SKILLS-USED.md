# Skills used

spice: 4

| Skill | Loaded | What it changed / not relevant: reason |
|---|---|---|
| design-director:design-director | yes | brief (design/BRIEF.md): room #0b0d12, paper #f4efe3, ruled blue, margin red, graphite; Bricolage Grotesque + Instrument Sans/Serif + Kalam + JetBrains Mono; three concepts, picked BOLD with the WILD ending grafted; bold pass in design/BOLD.md |
| shape-guard:shape-guard | yes | dealt deck-stepper (never used before); data-architecture on html and a data-view per beat; publish check PASS, closest past build 40% (limit 55%) |
| design-taste-frontend | yes | buttons as verb plus object ("Hold to open the book", "Hold to decide"); no captions under visuals; equal content edges; press and hover steps on every control. Its one-section-per-screen and photograph rules do not apply to a one-screen talk (spice 4: the picked concept leads) |
| ui-ux-pro-max:ui-ux-pro-max | no | not relevant: palette and type come from the object in the picked concept (exercise-book paper, ruled lines, margin red, pencil graphite, lamp light), so a reference system had nothing left to set |
| design-md-library | no | not relevant: no brand to match; the group has no identity beyond its name and the page is built from the exercise book |
| emil-design-eng | yes | easing tokens --ease cubic-bezier(.23,1,.32,1) and --ease-io; press scale .97; exits .25 s against entrances .8 to 1.1 s; 70 ms staggers; clip-path and stroke-dash reveals instead of fades; hover gated to fine pointers |
| apple-design | yes | hold ring answers on press for pointer, touch and keys (html.holding) and lets go with an exponential decay instead of a linear stop; solid surfaces under prefers-reduced-transparency and prefers-contrast; size-specific tracking kept (-.035em display, +.14 to .2em mono caps) |
| vectorlab-ux-skills:ux-audit | yes | found beats 4 and 8 running into the dock at 1280x720: added a short-screen layout (max-height 800); desk labels clamped inside the viewport at 375; hit targets confirmed 44 px or more; no sideways scroll at 375, 1280, 1366 |
| fixing-accessibility | yes | role=status line announces each beat and the trust figure; screen-reader copies of the typed rows and the five desk labels; pen red darkened to #b3180f on paper (contrast); dock idle opacity .4 to .7; aria-expanded and aria-controls on Notes; main is a focus target |
| fixing-metadata | yes | twitter:title and description; og:image:alt; apple-touch-icon; share image regenerated from the current title frame |
| fixing-motion-performance | yes | reveal blur cut from 10 px to 6 px; .hands uses a display toggle plus opacity instead of a max-height animation; skip link moves by transform instead of top |
| ten-checks:ten-checks | yes | all transform transitions moved to the easing token (9 places); spacing snapped to the 4-8-12-16-24-32-48 scale (17 values to under 16); words paint before the 3D is built; the room settles toward the desk on arrival; per-beat stills when there is no GPU (Lighthouse mobile 28 to 66 on that path). Check 10 (contact action on the last screen) still FAILS: see the report |
| jury:jury | yes | not relevant: loaded, concept and swap test pass, three asset rounds and three benchmarks recorded; the blind round was stopped before scoring because master said to publish, so there is no score yet |
| humanizer:humanizer | yes | "Roughly double" corrected to "More than double" (the figure is x2.3); "The book is ours. The words are ours. For now." merged to one sentence plus the turn; a restating closer cut from the beat 6 notes |
| gamedev:threejs-materials-lighting | yes | not relevant: loaded, nothing applied yet; its one finding is that the metal parts (lamp rods, pencil ferrule, phone) have no environment to reflect, which is written up as the next model fix |
| @bold | - | spice 4; picked BOLD "The Exercise Book" over SAFE "glass cards over a glowing orb"; signature: the-ink-flood; swap test pass |
| @structure | - | not relevant: one deck with one structure, covered by the shape-guard row; no app page patterns |
| @build | - | not relevant: static HTML, CSS and one module with no framework, no forms, tables, empty states or icon-only buttons beyond the two labelled arrows; motion is CSS transitions and one rAF loop, so GSAP was not added |
| @references | - | not relevant: no client brand or design system; the three live references are named in design/BRIEF.md and design/RISKS.md |
| @copy | - | not relevant: no forms, errors or microcopy flows; the talk copy went through the humanizer row |
| @imagery | - | not relevant: nothing generated or licensed; every pixel is drawn in code (procedural ruled paper, canvas handwriting, modelled desk) and the fallback stills are captures of that scene |
| @motion | - | not relevant: covered by the emil-design-eng, apple-design and fixing-motion-performance rows; no scroll-driven motion on a page that does not scroll |
| @3d | - | not relevant: plain three.js r170 with hand-written shaders and no React, so the r3f-* skills do not apply; lighting went through the threejs-materials-lighting row |
| @3d-assets | - | not relevant: no Blender step; the book, desk, lamp, pencil, ruler and phone are built from code (extruded rounded slabs, lathe profiles, instanced desks) so the pages can bend, turn and take ink in the shader |
| @accessibility | - | not relevant: covered by the fixing-accessibility and ux-audit rows (keyboard path, focus rings and labels checked there) |
| @performance | - | not relevant: covered by the fixing-motion-performance and ten-checks rows; no LCP image on the 3D path |
| @qa | - | not relevant: covered by the ten-checks and jury rows; captures at 1440, 1366, 1280, 390 and 375 with zero console errors |
