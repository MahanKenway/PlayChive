#!/usr/bin/env python3
"""Strict PR & Cue AI quality gate for PLAYCHIVE blog articles.

Checks:
- EN/FA slug parity
- Required frontmatter + ISO dates + description length
- Real game IDs (prevents hallucinated games)
- Zero duplicate or overly similar titles
- Safe URL schemes (no javascript:/data:)
- Minimum content length & BLUF keyTakeaway
- External source citations present
"""
from __future__ import annotations

import importlib.util
import json
import re
import sys
from difflib import SequenceMatcher
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
_spec = importlib.util.spec_from_file_location("build_blog", ROOT / "scripts" / "build-blog.py")
bb = importlib.util.module_from_spec(_spec)
assert _spec and _spec.loader
_spec.loader.exec_module(bb)


def main() -> int:
    games = bb.load_games()
    errors: list[str] = []
    warnings: list[str] = []

    en_posts = bb.load_lang_posts("en", games)
    fa_posts = bb.load_lang_posts("fa", games)

    en_slugs = {p["slug"] for p in en_posts}
    fa_slugs = {p["slug"] for p in fa_posts}

    if en_slugs != fa_slugs:
        only_en = sorted(en_slugs - fa_slugs)
        only_fa = sorted(fa_slugs - en_slugs)
        if only_en:
            errors.append(f"Missing Persian (fa) translation for: {only_en}")
        if only_fa:
            errors.append(f"Missing English (en) translation for: {only_fa}")

    for lang, posts in (("en", en_posts), ("fa", fa_posts)):
        titles = []
        for p in posts:
            label = f"{lang}/{p['slug']}"
            if not (20 <= len(p["title"]) <= 80):
                warnings.append(f"{label}: title length {len(p['title'])} (ideal 25-70)")
            if not (70 <= len(p["description"]) <= 175):
                warnings.append(f"{label}: description length {len(p['description'])} (ideal 70-165)")
            if p["wordCount"] < 180:
                errors.append(f"{label}: too thin ({p['wordCount']} words; minimum 180)")
            if not str(p.get("keyTakeaway") or "").strip():
                warnings.append(f"{label}: missing keyTakeaway (recommended for GEO/BLUF)")
            if not (p.get("sources") or []):
                warnings.append(f"{label}: no cited sources listed")
            if re.search(r"(?:javascript|data|vbscript):", p["body"], re.I):
                errors.append(f"{label}: forbidden URL scheme found in markdown body")
            for prev_slug, prev_title in titles:
                sim = SequenceMatcher(None, p["title"].lower(), prev_title.lower()).ratio()
                if sim > 0.82:
                    errors.append(f"{label}: title too similar to {prev_slug} ({sim:.2f})")
            titles.append((p["slug"], p["title"]))

    # Verify generated HTML files exist and contain hreflang + canonical + JSON-LD
    for lang, posts in (("en", en_posts), ("fa", fa_posts)):
        prefix = ROOT / ("fa/blog" if lang == "fa" else "blog")
        for slug in [p["slug"] for p in posts] + [""]:
            fp = (prefix / slug / "index.html") if slug else (prefix / "index.html")
            if not fp.exists():
                errors.append(f"Missing generated file: {fp.relative_to(ROOT)}")
                continue
            txt = fp.read_text(encoding="utf-8")
            for needle in ('rel="canonical"', 'hreflang="en"', 'hreflang="fa"', 'application/ld+json'):
                if needle not in txt:
                    errors.append(f"{fp.relative_to(ROOT)}: missing {needle}")

    for req in (
        "sitemap-blog.xml",
        "llms-blog.txt",
        "data/blog-index.json",
        "src/blog-links.js",
        "blog/rss.xml",
        "fa/blog/rss.xml",
        "blog/atom.xml",
        "fa/blog/atom.xml",
        "blog/mrss.xml",
        "fa/blog/mrss.xml",
        "blog/feed.json",
        "fa/blog/feed.json",
    ):
        if not (ROOT / req).exists():
            errors.append(f"Missing generated output: {req}")

    print(f"blog check: {len(en_posts)} EN, {len(fa_posts)} FA, {len(errors)} error(s), {len(warnings)} warning(s)")
    for w in warnings:
        print("WARN:", w)
    for er in errors:
        print("ERR:", er)
    return 1 if errors else 0


if __name__ == "__main__":
    raise SystemExit(main())
