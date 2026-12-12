#!/usr/bin/env python3
"""Generate the KeyOnDuty website photos with the OpenAI Images API.

Usage: python3 docs/images/generate_images.py <name> [<name> ...] [--suffix=b]
Reads the API key from the repo .env (OPENAI=...) without printing it.
Writes docs/images/raw/<name>[-suffix].png.
"""
import base64
import json
import pathlib
import sys
import urllib.error
import urllib.request

ROOT = pathlib.Path(__file__).resolve().parents[2]
RAW = ROOT / "docs" / "images" / "raw"

COMMON = (
    " Photorealistic editorial photo, calm and trustworthy, small U.S. rental property context, "
    "natural or practical light, shallow depth of field, 3:2 landscape. Absolutely no text, no letters, "
    "no numbers, no logos, no brand names, no trademarks, no watermarks. "
    "No identifiable human face anywhere in the frame."
)

PROMPTS = {
    "hero-night": (
        "A modern generic smartphone lying on a wooden bedside nightstand at night, its screen glowing "
        "softly with an abstract notification card made of plain shapes (a small teal circle icon and "
        "gray bars, no readable text). Beside it a set of brass house keys on a simple ring. Behind, "
        "slightly out of focus through a window, a quiet two-story suburban rental duplex at night with "
        "one warmly lit window and a porch light. Deep navy (#101b31) night tones, subtle teal (#136d64) "
        "and mint glow from the screen, warm amber porch light. Peaceful, nobody in the shot."
    ),
    "request-leak": (
        "Close-up under an open kitchen sink cabinet in a tidy apartment at night: water dripping from a "
        "loose pipe joint onto the cabinet floor, a shallow puddle spreading onto the floor tiles, a "
        "flashlight beam lighting the chrome and white PVC pipes and the shut-off valve. A plastic bucket "
        "partly in frame. Unbranded items. Nobody in the shot. Cool navy shadows with teal reflections."
    ),
    "request-heat": (
        "A plain unbranded wall thermostat with a blank dark display (no digits) on a light wall in a "
        "small apartment in winter, a window beside it with frost on the glass and snow outside, a knit "
        "blanket on an armchair in the foreground softly blurred. Cold blue morning light. Nobody in the "
        "shot. Navy and soft teal tones."
    ),
    "request-power": (
        "A dark apartment hallway during a power outage: a flashlight beam lands on an open residential "
        "breaker panel with neat rows of breakers without any labels or text, the rest of the hallway in "
        "deep navy shadow. Nobody in the shot. Subtle teal highlights on metal."
    ),
    "request-repair": (
        "Close-up of a handyman's gloved hands tightening the hinge of a white kitchen cabinet door with a "
        "screwdriver in a bright, tidy rental apartment, an open toolbox softly blurred on the counter. "
        "Only gloved hands and forearms visible, no face. Unbranded tools. Daylight, navy and teal accents."
    ),
}


def api_key():
    for line in (ROOT / ".env").read_text().splitlines():
        if line.startswith("OPENAI="):
            return line.split("=", 1)[1].strip().strip('"').strip("'")
    raise SystemExit("OPENAI key not found in .env")


def generate(name, suffix, model):
    body = json.dumps(
        {
            "model": model,
            "prompt": PROMPTS[name] + COMMON,
            "size": "1536x1024",
            "quality": "high",
            "output_format": "png",
            "n": 1,
        }
    ).encode()
    req = urllib.request.Request(
        "https://api.openai.com/v1/images/generations",
        data=body,
        headers={"Authorization": f"Bearer {api_key()}", "Content-Type": "application/json"},
    )
    with urllib.request.urlopen(req, timeout=600) as res:
        data = json.load(res)
    out = RAW / f"{name}{'-' + suffix if suffix else ''}.png"
    out.write_bytes(base64.b64decode(data["data"][0]["b64_json"]))
    print(f"{out.relative_to(ROOT)} ({model})")


def main():
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    suffix = next((a.split("=", 1)[1] for a in sys.argv[1:] if a.startswith("--suffix=")), "")
    RAW.mkdir(parents=True, exist_ok=True)
    for name in args or PROMPTS:
        try:
            generate(name, suffix, "gpt-image-2")
        except urllib.error.HTTPError as err:
            msg = err.read().decode(errors="replace")[:300]
            print(f"{name}: gpt-image-2 failed ({err.code}): {msg}")
            if err.code in (400, 404) and "model" in msg.lower():
                generate(name, suffix, "gpt-image-1")
            else:
                raise


if __name__ == "__main__":
    main()
