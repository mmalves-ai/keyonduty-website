# Image generation prompts

All five photos were generated on December 12, 2026 with the OpenAI Images API (`POST /v1/images/generations`, model `gpt-image-2`, size `1536x1024`, quality `high`, output `png`, n=1) by `generate_images.py`. Every prompt is the scene text below followed by the common suffix. One generation per image, no retries; each result was inspected (no text, logos, trademarks, faces or visible artifacts).

## Common suffix

```text
Photorealistic editorial photo, calm and trustworthy, small U.S. rental property context, natural or practical light, shallow depth of field, 3:2 landscape. Absolutely no text, no letters, no numbers, no logos, no brand names, no trademarks, no watermarks. No identifiable human face anywhere in the frame.
```

## hero-night

Raw file: `raw/hero-night.png`

```text
A modern generic smartphone lying on a wooden bedside nightstand at night, its screen glowing softly with an abstract notification card made of plain shapes (a small teal circle icon and gray bars, no readable text). Beside it a set of brass house keys on a simple ring. Behind, slightly out of focus through a window, a quiet two-story suburban rental duplex at night with one warmly lit window and a porch light. Deep navy (#101b31) night tones, subtle teal (#136d64) and mint glow from the screen, warm amber porch light. Peaceful, nobody in the shot.
```

## request-leak

Raw file: `raw/request-leak.png`

```text
Close-up under an open kitchen sink cabinet in a tidy apartment at night: water dripping from a loose pipe joint onto the cabinet floor, a shallow puddle spreading onto the floor tiles, a flashlight beam lighting the chrome and white PVC pipes and the shut-off valve. A plastic bucket partly in frame. Unbranded items. Nobody in the shot. Cool navy shadows with teal reflections.
```

## request-heat

Raw file: `raw/request-heat.png`

```text
A plain unbranded wall thermostat with a blank dark display (no digits) on a light wall in a small apartment in winter, a window beside it with frost on the glass and snow outside, a knit blanket on an armchair in the foreground softly blurred. Cold blue morning light. Nobody in the shot. Navy and soft teal tones.
```

## request-power

Raw file: `raw/request-power.png`

```text
A dark apartment hallway during a power outage: a flashlight beam lands on an open residential breaker panel with neat rows of breakers without any labels or text, the rest of the hallway in deep navy shadow. Nobody in the shot. Subtle teal highlights on metal.
```

## request-repair

Raw file: `raw/request-repair.png`

```text
Close-up of a handyman's gloved hands tightening the hinge of a white kitchen cabinet door with a screwdriver in a bright, tidy rental apartment, an open toolbox softly blurred on the counter. Only gloved hands and forearms visible, no face. Unbranded tools. Daylight, navy and teal accents.
```
