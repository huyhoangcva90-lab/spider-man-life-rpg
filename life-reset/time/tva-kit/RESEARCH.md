# TVA research and implementation review

## Evidence and design decisions

| Source | What it establishes | Decision for Spider |
| --- | --- | --- |
| [Darby Faccinto interview](https://www.pushing-pixels.org/2023/04/22/the-art-and-craft-of-screen-graphics-interview-with-darby-faccinto.html) | Retro screen design follows the physical props; simple compositions require deliberate hierarchy. | Use legible headings and purposeful time data. Avoid decorative widgets, tiny pseudo-data or high-tech glass treatments. |
| [Stephen Lawes / Cantina Creative interview](https://schoolofmotion.com/blog/designing-the-ui-of-tomorrow-stephen-lawes-of-cantina-creative) | Screen graphics serve story, environment and a plausible operator workflow. | In the real app, source data and actual interaction states drive feedback. Keep illustrative branching timelines in the labeled preview only. |
| [Kasra Farahani, Season Two](https://zafron.com/case-loki-season-two) | The industrial systems beneath the TVA use a different, greener and earlier-period direction than its front-facing spaces. | Treat warm office/TemPad references and industrial maintenance references as distinct directions; one brown overlay is not a full TVA reconstruction. |
| [Skywalker Sound team interview](https://www.asoundeffect.com/loki-sound/) | The TVA sound approach includes mundane, aged and low-tech mechanical/electronic character. | Our short synthesized cues are an initial functional sound vocabulary, not a sound-identical reproduction of film effects. No score or dialogue is imported. |

These are published source statements and our explicit application decisions. We have not obtained or audited studio project files, animation rigs, isolated film SFX stems or the unavailable ADG PDF. Colors, duration values, waveforms and CSS in this repository are our implementation choices, not official Marvel specifications.

## Skill review

Applied **UI UX Pro Max** and **Frontend Design**. Ran the skill's design-system search for an existing retro calendar/productivity interface, then its UX search for audio, reduced motion, contrast and touch targets. The search suggested useful micro-interaction and accessibility checks, but its generic blue palette and marketing-page structure were rejected in favor of the actual TVA references and the owner's approved calendar layout.

The retained direction is paper, tobacco and olive surfaces with restrained amber emphasis. System sans remains readable for event names; monospace is reserved for date/technical labels. Source activity colors remain functional. This is a personal productivity interface with TVA cues, not an attempt to reproduce every cinematic screen at phone size.

## Review findings addressed

- Keep the original circular clock, 24 numbers, agenda and existing five-section shell. No film-style fake counters or decorative loading claims.
- Settings are opt-in. Cancel changes nothing. Sound starts only after a user interaction, including after restored preferences.
- Fixed the first-use AudioContext resume race. A pending cue is cancelled when sound is muted, rather than playing late.
- Muting/zero volume stops active sources. Hiding the document stops active audio. Playback caps overlapping voices and volume.
- Preview section labels now use 12px; the settings library link has a 44px minimum target. Motion respects reduced-motion preferences.
- Seven WAV files remain original synthesized exports. They are useful starter cues; perceptual similarity to the show's exact sound cannot be inferred from automated tests.

## Verification and limits

Four focused audio tests cover initial silence, delayed browser resume, mute during resume, active-voice cancellation and hidden-document behavior. Browser checks at 330, 390 and 1280px cover Cancel, Save, preference restoration without startup audio, sound preview/mute, downloadable WAVs, unchanged clock center, all 24 numbers and zero Notion/Google writes.

The research supports the visual direction and interaction constraints. It does not establish a pixel-accurate film recreation or a listening-panel quality judgment. A closer art pass should compare approved reference frames with real calendar data, while preserving the current layout. A future industrial-green variation should be reviewed separately instead of silently replacing the warm theme.

## Subsequent composition approval

The owner subsequently approved combining the TVA treatment, Miss Minutes and coordinated feedback in Time. The visual treatment is now the default for new profiles while saved appearance choices remain respected; sound remains opt-in. See `../../../docs/TVA_TIME_COMPOSITION.md` in the repository for the geometry and interaction verification. The original circle/agenda layout remains the baseline.
