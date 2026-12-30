# RED STRING — Procedural Detective Investigation Engine

Generate a brand-new, **logically solvable** fictional murder mystery every time you click **New Case** — complete with suspects, secret motives, minute-by-minute timelines, physical forensics, deliberate witness contradictions, and a visual red-string corkboard.

**🕵️ Live Demo:** https://boookmarked.github.io/red-string/

## How It Works
- **Deterministic Seeded Generator (`mulberry32`):** Every case has a shareable/replayable Case Number (`#CASE-XXXX`) across 3 settings (*Blackwood Manor*, *The Mercer Gallery*, *Voss Observatory*).
- **Guaranteed Solvable Logic:** 1 true culprit with a fabricated alibi, an eyewitness who saw movement near the crime scene, red-herring secrets for innocent suspects, and timestamped forensic clues that contradict the culprit's story.
- **Search & Interrogate:** Inspect 6 rooms for clues, question all 5 suspects on alibi/witness/motive, and **Present Evidence** to crack lies right to their face.
- **Live Timeline & Red-String Corkboard:** Chronological reconstruction automatically highlights contradictions in red, paired with a dynamic SVG pin-board.
- **Arrest Warrant & Debrief:** Choose culprit, weapon, motive, and key contradicting evidence to receive your Detective Rank (*Master Sleuth / Lead Inspector / Junior Detective / Wrongly Arrested*) and see the full true timeline.

## Tech Stack
Pure **HTML5 + CSS + Vanilla JavaScript + Inline SVG** (zero dependencies, zero build step).
