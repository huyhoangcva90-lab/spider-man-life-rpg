# TVA design, FX and SFX kit

A reusable reference and implementation kit for this personal Spider project. It collects primary-source links and supplies original web components/effects/audio. It does not claim to contain the film's proprietary UI project files, footage, sounds, score or production rigs.

## References

- [Darby Faccinto / Cantina Creative](https://www.darbyfui.com/loki): screen-design reference for terminal displays, charts and TemPad interfaces. Translate the restrained display hierarchy rather than adding unreadable dummy readouts.
- [Kasra Farahani](https://zafron.com/case-loki-season-one): tactile mid-century institutional materials, warm earth tones and analog machinery. These support paper, tobacco, olive and amber choices in this kit; the hex values below are our own palette, not an official Marvel specification.
- [Skywalker Sound team interview](https://www.asoundeffect.com/loki-sound/): describes vintage processing, mechanical character and low-tech sounds as foundations of the TVA. Our short synthesized cues follow that general design direction and do not sample the show's audio.
- [Rising Sun Pictures](https://www.rsp.com.au/our-work/filmography/loki-season-2/): Miss Minutes production reference. Existing fan sprite attribution stays in the separate Miss Minutes folder.
- Additional official BTS and ADG presentation links are cataloged in `sources.json`. The PDF remains an external link because direct retrieval failed TLS; no local copy is implied.

## Original UI palette

Paper `#f1e7cf`, terminal `#212b23`, ink `#292d25`, amber `#cb8039`, tobacco `#704923`, muted olive `#5d5d4d`. System sans for tasks, system monospace for technical headings and time data. Preserve source activity colors and selected/current outlines, keyboard focus and the original clock/agenda layout.

## Effects and sounds

`kit.mjs`: `createTvaKit()`, `.configure({theme,sound,volume})`, `.feedback(cue,element)` and `.effect(cue,element)`. Seven cues: key, open, close, scan, confirm, warning and stamp. WAV exports are in `sfx/`; regenerate with `node tools/build_tva_sfx.mjs`. The bank is original 24kHz mono PCM synthesized from short oscillator envelopes, not downloaded film recordings. No music, voice or continuous ambient loops.

Static scanlines belong only on demo terminal panels, never over activity labels or the main clock. Short effects use opacity/translation, avoid flashing and respect reduced motion.

## Time integration

Open More options → TVA appearance & sound. The TVA appearance is the default for new profiles following the owner's composition approval; existing saved appearance choices remain respected. Sound defaults off. Save applies local preferences; Cancel changes nothing. AudioContext is not created on startup and persisted sound consent still requires a fresh user interaction before playback. Volume is capped at 30%. UI clicks can sound only after opt-in. Opening an actual event detail gets the opening effect. These interactions do not change Notion/Google records or imply a successful remote write.

The library page is explicitly a preview with example data, separate from the live Time screen. It provides all cue/effect samples, downloads and reference links. Miss Minutes' fan-art conditions remain separate from the original CSS and synthesized audio.

## Research review

See [source-to-design decisions, skill review and verification](./RESEARCH.md). The sound controller also cancels pending/active cues on mute and stops audio when the document becomes hidden. The kit remains an interpretation, not a full film UI reconstruction.

## Combined Time composition

The updated Time treatment combines warm paper/olive instrument surfaces, restrained amber accents, mechanical controls and Miss Minutes. The original dial/agenda geometry is retained. The hover readout uses the existing lower control strip, keeping all hour numbers clear. A desktop-only brand label and a source-driven mascot status light do not add a new navigation row.

Miss Minutes reacts to greeting, event details and manual Google refresh results. A refresh confirmation sound is emitted only after the Google request actually completes successfully; partial/failing refreshes use the warning cue. Automatic initial reads remain silent.

Use `../index.html?appearance=tva` or `?appearance=classic` for a per-page comparison. The URL overrides appearance without writing preferences; Save in TVA settings makes the current choice persistent.

## Screenshot review

[Before/after gallery](./review/index.html) covers seven viewport/content scenarios with controlled example data. The dial now adapts to short desktop height, protects the full Sleep card and uses a thinner rim with stronger dark-mode numerals. The gallery images are only loaded on that review page.
