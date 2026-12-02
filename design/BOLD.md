# Bold pass: The Exercise Book

Screenshot of the build at the signature beat (1440 x 810): `design/build-ink-flood.jpg`

![The ink flood](build-ink-flood.jpg)

1. **Hero swap: could this hero go on another trade with a new logo?** No. The hero is a pupil's exercise book on a school desk with the talk's question handwritten on the first page. Put a bank's logo on it and it makes no sense. The jury swap test on the redacted concept passed (`design/concept.verdict.json`).

2. **What does this page do that no template does?** The presenter holds a key and the AI's red ink floods the book and retypes the pupil's handwriting in machine type, leaving one word, "think", that it cannot rewrite. At the last gate the left page heals back to handwriting and the right page stays typed, so the verdict "Both." is shown by the book itself.

3. **Type at an extreme.** Yes. Bricolage Grotesque 800 at 88% width runs to 168 px for "AI: Hero or Heartbreak?" and "But," and Instrument Serif italic sits inside the same headline for the human voice. Kalam is used only for handwriting on the paper, JetBrains Mono only for the machine.

4. **Colour: one committed move.** Yes. The whole room changes from warm lamp light on cream paper to red at the flip: lamp, vignette, accent, trust meter, hold ring and the typed ink all turn together. It turns back only halfway at the verdict.

5. **One safe default removed.** The first version's glass cards over a glowing orb and grid floor are gone (they are anti-references 1 and 3 in `RISKS.md`). There is no card grid: facts sit on torn exercise-book paper taped to the screen, and the energy figure is two bars that grow out of the page.

6. **The signature ties to a client fact.** Yes. The group's sharpest worry in their own deck is pupils letting AI write their work and no longer thinking. The ink flood shows exactly that happening to one pupil's essay.

7. **The headline says something only this client can say.** "AI: Hero or Heartbreak?" is the group's own title, and the closing "So who decides?" uses their name: a baraza is a council that sits in a circle, which is what the camera reveals (five desks: Government, School, Teachers, Parents, You).

8. **Pre-mortem: why would a juror call this forgettable?** "A dark 3D scene with text on the left" is a common layout, and the first build's models were plain boxes. Fixes made: rounded bevelled desk, lathe-turned lamp with brass rods, a pencil that writes each page at reading speed, tally marks and doodles drawn on the paper, a report-card trust meter with a teacher's grade stamp, paper cards cut from the same ruled sheet. Still open: the text column layout itself is conventional on the non-signature beats.

9. **Tomorrow test, one sentence.** "The talk about AI that happened inside a school exercise book, where the AI's red ink took over the pupil's handwriting and couldn't rewrite the word think."

10. **Still passes.**
    - Keyboard: yes. Arrows, Space, Enter, PageUp/PageDown, Home/End, N for notes, F for fullscreen; gates hold with Space or Enter; focus rings visible.
    - Reduced motion: yes. Page turns, flood and camera moves become near-instant changes, no blur, no sway.
    - No sideways scroll at 390 and 375: yes (measured 0 px on all 13 beats).
    - 60 fps on the owner's laptop: **not proven.** Measured on the Celeron N4100 / UHD 600: about 20 to 25 ms per frame at full resolution, about 12 ms at 0.75 resolution. The page now starts at 0.8 resolution on 4-core machines and adjusts between 0.55 and 1.0 from measured frame times. The test browser presents only about 2 frames a second with WebGL on screen, so smoothness on a real display has to be judged in normal Chrome.
