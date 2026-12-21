# EnNunG v2 "Ember": the brief every part follows

EnNunG is an open-source, fully local voice tool for macOS. Hold Right Option, speak, and it plans
the action with a local model, checks it against safety levels 0–4 (Look, Create, Edit, Outward,
Critical) and the mode (Easy, Balanced, Deep work, Present), asks in an approval panel when needed,
then acts. Nothing leaves the Mac. Name: என்னுங்க (EnNunG), a respectful "Hey" in Kongu Tamil.

## The look (reverse-engineered from ennung-site/docs/v3-samples/a-hero.png)
- Black and yellow. True black notch and capsule; one warm yellow ("ember", tokens.css) for the
  glyph, the waveform, focus and the word being heard; an ember glow on the screen behind the
  notch, with a faint dusk violet in the falloff and a fine 48 px grid fading out.
- Words UI: what you say is the interface. Inside the capsule the transcript is SF Mono, large;
  words already heard are white, the word being heard sits on an ember-soft pill with dark text,
  words not yet heard are 28% white. A short ember waveform of rounded bars sits under them.
- Glyph: the EnNunG mark is a rounded capsule outline with an N drawn inside (viewBox 20×12,
  rect rx 5.3, path M7.4 8.4V3.6l5.2 4.8V3.6), stroked in ember.
- Capsule: grows out of the notch; flat top joins the notch, big bottom radius (34 px open,
  14 px at rest). Left wing: glyph. Right wing: one state word ("Listening", "Heard",
  "Understanding", "Waiting for you", "Acting", "Done") in 60% white.
- Approval panel: the capsule grown into a panel: question (SF Pro semibold), step rows with
  level symbols in level colours, an SF Mono preview card, Cancel (esc) and Approve (⏎) with
  approve in system blue; level 4 = "Approve · hold ⏎" with a filling ring, never by voice.
- Type: system fonts only (SF Pro Display/Text, SF Mono). No webfonts.
- Motion only in answer to the user (press, hold, scroll into view). Spring: tokens --spring.

## Words (copy rules)
Plain, short, first person where natural. No slogans, no "AI", no "powerful/seamless/magic", no
all-caps labels, no eyebrow labels, no accenting one word in a headline. One sentence per block
where possible. Facts over adjectives ("Works with Wi-Fi off").

Read .claude/skills/frontend-design/SKILL.md (Anthropic's official frontend-design skill) and
follow it, within the constraints above.
