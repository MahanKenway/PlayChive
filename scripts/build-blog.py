#!/usr/bin/env python3
"""Build the PLAYCHIVE bilingual Journal/Blog (EN + FA) with full SEO/GEO outputs.

Reads:
  content/blog/en/*.md
  content/blog/fa/*.md
  data/games.json

Writes:
  blog/index.html, blog/<slug>/index.html
  fa/blog/index.html, fa/blog/<slug>/index.html
  blog/rss.xml, fa/blog/rss.xml
  blog/atom.xml, fa/blog/atom.xml
  blog/mrss.xml, fa/blog/mrss.xml
  blog/feed.json, fa/blog/feed.json
  sitemap-blog.xml
  llms-blog.txt
  md/blog/index.md, md/blog/<slug>.md
  md/fa/blog/index.md, md/fa/blog/<slug>.md
  data/blog-index.json
  data/blog-search-en.json, data/blog-search-fa.json
  src/blog-links.js
  assets/blog/og/<slug>.png (and .svg fallback)
"""
from __future__ import annotations

import html
import json
import math
import os
import re
import shutil
import subprocess
import sys
import xml.etree.ElementTree as ET
from datetime import datetime, timezone
from email.utils import format_datetime
from pathlib import Path
from typing import Any
from urllib.parse import urlparse

ROOT = Path(__file__).resolve().parent.parent
CONTENT_DIR = ROOT / "content" / "blog"
DATA_DIR = ROOT / "data"
BASE = "https://playchive.ir"
BRAND = "PLAYCHIVE"
DEFAULT_OG = f"{BASE}/assets/og-playchive-1200x630.png"
SAFE_SCHEMES = {"http", "https"}
SLUG_RE = re.compile(r"^[a-z0-9]+(?:-[a-z0-9]+)*$")
DATE_RE = re.compile(r"^\d{4}-\d{2}-\d{2}$")

FA_DIGITS = str.maketrans("0123456789", "۰۱۲۳۴۵۶۷۸۹")
FA_MONTHS = [
    "", "ژانویه", "فوریه", "مارس", "آوریل", "مه", "ژوئن",
    "ژوئیه", "اوت", "سپتامبر", "اکتبر", "نوامبر", "دسامبر",
]
EN_MONTHS = [
    "", "Jan", "Feb", "Mar", "Apr", "May", "Jun",
    "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
]


def e(val: Any) -> str:
    return html.escape(str(val), quote=True)


def fa_num(val: Any) -> str:
    return str(val).translate(FA_DIGITS)


def safe_url(raw: str, allow_relative: bool = True) -> str | None:
    u = raw.strip()
    if not u:
        return None
    if allow_relative and (u.startswith("/") or u.startswith("./") or u.startswith("../") or u.startswith("#")):
        if u.startswith("//"):
            return None
        return u
    parsed = urlparse(u)
    if parsed.scheme.lower() in SAFE_SCHEMES and parsed.netloc:
        return u
    return None


def fmt_date(date_str: str, lang: str) -> str:
    y, m, d = (int(x) for x in date_str.split("-"))
    if lang == "fa":
        return f"{fa_num(d)} {FA_MONTHS[m]} {fa_num(y)}"
    return f"{EN_MONTHS[m]} {d}, {y}"


def iso_dt(date_str: str) -> str:
    return f"{date_str}T09:00:00Z"


def rfc822(date_str: str) -> str:
    y, m, d = (int(x) for x in date_str.split("-"))
    return format_datetime(datetime(y, m, d, 9, 0, tzinfo=timezone.utc))


def load_games() -> dict[str, dict[str, Any]]:
    raw = json.loads((DATA_DIR / "games.json").read_text(encoding="utf-8"))
    out: dict[str, dict[str, Any]] = {}
    for g in raw["games"]:
        out[g["id"]] = g
    return out


# ------------------------------------------------------------------ frontmatter parser (pure stdlib)

def _unquote(s: str) -> Any:
    s = s.strip()
    if not s:
        return ""
    if s in ("true", "True"):
        return True
    if s in ("false", "False"):
        return False
    if (s.startswith('"') and s.endswith('"')) or (s.startswith("'") and s.endswith("'")):
        return s[1:-1]
    return s


def parse_frontmatter(text: str, path: Path) -> tuple[dict[str, Any], str]:
    text = text.replace("\r\n", "\n")
    if not text.startswith("---\n"):
        raise ValueError(f"{path}: missing opening YAML frontmatter '---'")
    end = text.find("\n---\n", 4)
    if end == -1:
        raise ValueError(f"{path}: missing closing YAML frontmatter '---'")
    raw_fm = text[4:end]
    body = text[end + 5:].strip()

    meta: dict[str, Any] = {}
    lines = raw_fm.split("\n")
    i = 0
    while i < len(lines):
        line = lines[i]
        stripped = line.strip()
        if not stripped or stripped.startswith("#"):
            i += 1
            continue
        if ":" not in line or line.startswith(" "):
            raise ValueError(f"{path}: unexpected frontmatter line {i + 1}: {line!r}")
        key, rest = line.split(":", 1)
        key = key.strip()
        rest = rest.strip()
        if rest != "":
            meta[key] = _unquote(rest)
            i += 1
            continue
        # Parse list block (scalars or flat dicts)
        items: list[Any] = []
        i += 1
        while i < len(lines):
            sub = lines[i]
            if not sub.strip():
                i += 1
                continue
            if not sub.startswith("  ") and not sub.startswith("- "):
                break
            st = sub.strip()
            if st.startswith("- "):
                val = st[2:].strip()
                if ":" in val and not (val.startswith('"') or val.startswith("'") or val.startswith("http")):
                    dk, dv = val.split(":", 1)
                    obj: dict[str, Any] = {dk.strip(): _unquote(dv)}
                    i += 1
                    while i < len(lines):
                        nxt = lines[i]
                        if not nxt.strip():
                            i += 1
                            continue
                        if nxt.startswith("    ") and not nxt.strip().startswith("- "):
                            nk, nv = nxt.strip().split(":", 1)
                            obj[nk.strip()] = _unquote(nv)
                            i += 1
                        else:
                            break
                    items.append(obj)
                else:
                    items.append(_unquote(val))
                    i += 1
            else:
                raise ValueError(f"{path}: malformed list item at line {i + 1}: {sub!r}")
        meta[key] = items
    return meta, body


# ------------------------------------------------------------------ safe markdown + embeds

def slugify_heading(text: str) -> str:
    plain = re.sub(r"<[^>]+>", "", text)
    plain = re.sub(r"[^\w\u0600-\u06FF\s-]", "", plain, flags=re.UNICODE).strip().lower()
    slug = re.sub(r"[\s_]+", "-", plain)
    return slug[:64] or "section"


def render_inline(text: str) -> str:
    # Step 1: isolate inline code spans so their contents aren't treated as markup
    codes: list[str] = []

    def _save_code(m: re.Match[str]) -> str:
        idx = len(codes)
        codes.append(f"<code>{e(m.group(1))}</code>")
        return f"\x00CODE{idx}\x00"

    s = re.sub(r"`([^`]+)`", _save_code, text)
    # Step 2: escape all remaining raw HTML
    s = e(s)
    # Step 3: markdown links [label](url) with strict URL scheme allowlist
    def _link(m: re.Match[str]) -> str:
        label = m.group(1)
        url = safe_url(html.unescape(m.group(2)), allow_relative=True)
        if not url:
            return label
        ext = url.startswith("http://") or url.startswith("https://")
        extra = ' target="_blank" rel="noopener noreferrer"' if ext and not url.startswith(BASE) else ""
        return f'<a href="{e(url)}"{extra}>{label}</a>'

    s = re.sub(r"\[([^\]]+)\]\(([^)\s]+)\)", _link, s)
    # Step 4: bold & italic
    s = re.sub(r"\*\*([^*]+)\*\*", r"<strong>\1</strong>", s)
    s = re.sub(r"(?<!\*)\*([^*]+)\*(?!\*)", r"<em>\1</em>", s)
    # Step 5: restore code spans
    for idx, code_html in enumerate(codes):
        s = s.replace(f"\x00CODE{idx}\x00", code_html)
    return s


def render_game_card_html(game: dict[str, Any], lang: str, depth_prefix: str) -> str:
    url = game.get("publicUrl")
    playable = bool(game.get("playable") and url)
    art = game.get("artwork") or "assets/og-playchive-1200x630.png"
    art_src = art if art.startswith("http") else f"{depth_prefix}{art.lstrip('/')}"
    href = f"{depth_prefix}{url.lstrip('/')}" if playable and url else (safe_url(game.get("projectUrl") or "") or "#")
    cta = ("اجرای بازی" if lang == "fa" else "Launch game") if playable else ("مشاهده پروژه" if lang == "fa" else "View project")
    genre = game.get("genre", "")
    lic = game.get("license", "")
    desc = game.get("description", "")
    if lang == "fa":
        fa_desc = load_fa_descriptions().get(desc)
        if fa_desc:
            desc = fa_desc
    return (
        f'<aside class="blog-game-embed" data-game-id="{e(game["id"])}">'
        f'<div class="blog-game-media">'
        f'<img src="{e(art_src)}" alt="{e(game["name"])}" loading="lazy" decoding="async" />'
        f'</div>'
        f'<div class="blog-game-body">'
        f'<p class="blog-game-kicker">{e(genre)}<span aria-hidden="true"> · </span>{e(lic)}</p>'
        f'<h3 class="blog-game-title">{e(game["name"])}</h3>'
        f'<p class="blog-game-desc">{e(desc)}</p>'
        f'<div class="blog-game-actions">'
        f'<a class="retro-button retro-button-primary retro-button-compact" href="{e(href)}">{e(cta)} <span aria-hidden="true">↗</span></a>'
        f'</div>'
        f'</div>'
        f'</aside>'
    )


def render_compare_table_html(game_ids: list[str], games: dict[str, dict[str, Any]], lang: str, depth_prefix: str) -> str:
    cols = (
        ["بازی", "ژانر", "کنترل‌ها", "مجوز", "اجرا"]
        if lang == "fa"
        else ["Game", "Genre", "Controls", "License", "Play"]
    )
    rows = []
    for gid in game_ids:
        g = games.get(gid)
        if not g:
            continue
        url = g.get("publicUrl")
        href = f"{depth_prefix}{url.lstrip('/')}" if g.get("playable") and url else ""
        ctrl = ", ".join(g.get("controls") or ["keyboard"])
        play_cell = (
            f'<a href="{e(href)}">{"اجرا ↗" if lang == "fa" else "Launch ↗"}</a>'
            if href
            else ("خارجی" if lang == "fa" else "External")
        )
        rows.append(
            f"<tr>"
            f"<td><strong>{e(g['name'])}</strong></td>"
            f"<td>{e(g.get('genre', ''))}</td>"
            f"<td>{e(ctrl)}</td>"
            f"<td>{e(g.get('license', ''))}</td>"
            f"<td>{play_cell}</td>"
            f"</tr>"
        )
    thead = "".join(f"<th>{e(c)}</th>" for c in cols)
    return f'<div class="blog-table-wrap"><table class="blog-table"><thead><tr>{thead}</tr></thead><tbody>{"".join(rows)}</tbody></table></div>'


_FA_DESC_CACHE: dict[str, str] | None = None


def load_fa_descriptions() -> dict[str, str]:
    global _FA_DESC_CACHE
    if _FA_DESC_CACHE is not None:
        return _FA_DESC_CACHE
    out: dict[str, str] = {}
    p = ROOT / "src" / "i18n" / "fa-descriptions.js"
    if p.exists():
        txt = p.read_text(encoding="utf-8")
        for m in re.finditer(r'^\s*"((?:[^"\\]|\\.)*)":\s*"((?:[^"\\]|\\.)*)"', txt, re.M):
            k = json.loads(f'"{m.group(1)}"')
            v = json.loads(f'"{m.group(2)}"')
            out[k] = v
    _FA_DESC_CACHE = out
    return out


def render_markdown(
    body: str,
    games: dict[str, dict[str, Any]],
    lang: str,
    depth_prefix: str,
) -> tuple[str, list[dict[str, str]], int]:
    lines = body.split("\n")
    out: list[str] = []
    toc: list[dict[str, str]] = []
    used_ids: set[str] = set()
    i = 0

    def unique_id(label: str) -> str:
        base = slugify_heading(label)
        cand = base
        n = 2
        while cand in used_ids:
            cand = f"{base}-{n}"
            n += 1
        used_ids.add(cand)
        return cand

    while i < len(lines):
        line = lines[i]
        stripped = line.strip()
        if not stripped:
            i += 1
            continue

        # Custom embed: [[game:slug]]
        gm = re.fullmatch(r"\[\[game:([a-z0-9-]+)\]\]", stripped)
        if gm:
            gid = gm.group(1)
            if gid not in games:
                raise ValueError(f"Unknown game embed id: {gid}")
            out.append(render_game_card_html(games[gid], lang, depth_prefix))
            i += 1
            continue

        # Custom embed: [[compare:id1,id2,...]]
        cm = re.fullmatch(r"\[\[compare:([a-z0-9,-]+)\]\]", stripped)
        if cm:
            gids = [x.strip() for x in cm.group(1).split(",") if x.strip()]
            for gid in gids:
                if gid not in games:
                    raise ValueError(f"Unknown compare game id: {gid}")
            out.append(render_compare_table_html(gids, games, lang, depth_prefix))
            i += 1
            continue

        # Fenced code block
        if stripped.startswith("```"):
            lang_hint = stripped[3:].strip()
            code_lines = []
            i += 1
            while i < len(lines) and not lines[i].strip().startswith("```"):
                code_lines.append(lines[i])
                i += 1
            i += 1
            cls = f' class="language-{e(lang_hint)}"' if lang_hint else ""
            out.append(f'<pre class="blog-code"><code{cls}>{e(chr(10).join(code_lines))}</code></pre>')
            continue

        # Headings
        hm = re.match(r"^(#{2,4})\s+(.+)$", stripped)
        if hm:
            level = len(hm.group(1))
            text = hm.group(2).strip()
            hid = unique_id(text)
            if level == 2:
                toc.append({"id": hid, "text": re.sub(r"\*\*|\*|`", "", text)})
            out.append(f'<h{level} id="{e(hid)}">{render_inline(text)}<a class="heading-anchor" href="#{e(hid)}" aria-label="Link to section">#</a></h{level}>')
            i += 1
            continue

        # Markdown table
        if stripped.startswith("|") and i + 1 < len(lines) and re.match(r"^\s*\|[\s:|-]+\|\s*$", lines[i + 1]):
            headers = [c.strip() for c in stripped.strip("|").split("|")]
            i += 2
            body_rows = []
            while i < len(lines) and lines[i].strip().startswith("|"):
                cells = [c.strip() for c in lines[i].strip().strip("|").split("|")]
                body_rows.append("<tr>" + "".join(f"<td>{render_inline(c)}</td>" for c in cells) + "</tr>")
                i += 1
            thead = "".join(f"<th>{render_inline(h)}</th>" for h in headers)
            out.append(f'<div class="blog-table-wrap"><table class="blog-table"><thead><tr>{thead}</tr></thead><tbody>{"".join(body_rows)}</tbody></table></div>')
            continue

        # Blockquote
        if stripped.startswith(">"):
            qlines = []
            while i < len(lines) and lines[i].strip().startswith(">"):
                qlines.append(lines[i].strip().lstrip(">").strip())
                i += 1
            out.append(f'<blockquote class="blog-quote"><p>{render_inline(" ".join(qlines))}</p></blockquote>')
            continue

        # Unordered list
        if re.match(r"^[-*]\s+", stripped):
            items = []
            while i < len(lines) and re.match(r"^\s*[-*]\s+", lines[i]):
                item_text = re.sub(r"^\s*[-*]\s+", "", lines[i]).strip()
                items.append(f"<li>{render_inline(item_text)}</li>")
                i += 1
            out.append(f'<ul class="blog-list">{"".join(items)}</ul>')
            continue

        # Ordered list
        if re.match(r"^\d+\.\s+", stripped):
            items = []
            while i < len(lines) and re.match(r"^\s*\d+\.\s+", lines[i]):
                item_text = re.sub(r"^\s*\d+\.\s+", "", lines[i]).strip()
                items.append(f"<li>{render_inline(item_text)}</li>")
                i += 1
            out.append(f'<ol class="blog-list blog-list-ordered">{"".join(items)}</ol>')
            continue

        # Paragraph
        plines = []
        while i < len(lines):
            cur = lines[i].strip()
            if (
                not cur
                or cur.startswith("#")
                or cur.startswith("```")
                or cur.startswith(">")
                or cur.startswith("|")
                or cur.startswith("[[")
                or re.match(r"^[-*]\s+", cur)
                or re.match(r"^\d+\.\s+", cur)
            ):
                break
            plines.append(cur)
            i += 1
        out.append(f"<p>{render_inline(' '.join(plines))}</p>")

    plain_words = len(re.findall(r"[\w\u0600-\u06FF]+", re.sub(r"\[\[[^\]]+\]\]", " ", body)))
    return "\n".join(out), toc, plain_words


# ------------------------------------------------------------------ OG image generator (SVG + optional PNG)

def wrap_ascii(text: str, max_chars: int = 24, max_lines: int = 3) -> list[str]:
    words = text.split()
    lines: list[str] = []
    cur = ""
    for w in words:
        cand = f"{cur} {w}".strip()
        if len(cand) <= max_chars:
            cur = cand
        else:
            if cur:
                lines.append(cur)
            cur = w
            if len(lines) >= max_lines - 1:
                break
    if cur and len(lines) < max_lines:
        lines.append(cur)
    if len(" ".join(words)) > len(" ".join(lines)):
        lines[-1] = lines[-1][: max(1, max_chars - 1)].rstrip() + "…"
    return lines


def generate_og_card(post: dict[str, Any], out_dir: Path) -> str:
    """Create a crisp 1200x630 branded SVG + PNG (if ImageMagick convert exists) OG card."""
    out_dir.mkdir(parents=True, exist_ok=True)
    slug = post["slug"]
    svg_path = out_dir / f"{slug}.svg"
    png_path = out_dir / f"{slug}.png"
    title_lines = wrap_ascii(post["title"], max_chars=26, max_lines=3)
    cat = post.get("category", "Journal").upper()
    date_lbl = post["date"]
    tspans = "".join(
        f'<tspan x="72" dy="{0 if idx == 0 else 72}">{e(line)}</tspan>'
        for idx, line in enumerate(title_lines)
    )
    svg = f'''<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <defs>
    <pattern id="grid" width="48" height="48" patternUnits="userSpaceOnUse">
      <path d="M 48 0 L 0 0 0 48" fill="none" stroke="rgba(22,24,21,0.08)" stroke-width="1"/>
    </pattern>
  </defs>
  <rect width="1200" height="630" fill="#e7e6e0"/>
  <rect width="1200" height="630" fill="url(#grid)"/>
  <rect x="44" y="44" width="1112" height="542" fill="#f3f2ed" fill-opacity="0.72" stroke="#161815" stroke-width="1.5"/>
  <rect x="44" y="44" width="1112" height="6" fill="#b9c82d"/>
  <text x="72" y="118" font-family="DejaVu Sans Mono, monospace" font-size="22" font-weight="700" fill="#4c5049" letter-spacing="3">PLAYCHIVE JOURNAL  /  {e(cat)}</text>
  <text x="72" y="252" font-family="DejaVu Sans, sans-serif" font-size="60" font-weight="700" fill="#161815">{tspans}</text>
  <line x1="72" y1="490" x2="1128" y2="490" stroke="rgba(22,24,21,0.22)" stroke-width="1"/>
  <text x="72" y="538" font-family="DejaVu Sans Mono, monospace" font-size="22" fill="#4c5049">playchive.ir/blog/{e(slug)}/</text>
  <text x="1128" y="538" text-anchor="end" font-family="DejaVu Sans Mono, monospace" font-size="22" fill="#161815">{e(date_lbl)}</text>
</svg>
'''
    svg_path.write_text(svg, encoding="utf-8")

    # Render 1200x630 PNG directly via ImageMagick primitives (no rsvg-convert delegate needed)
    if shutil.which("convert"):
        try:
            def im_esc(s: str) -> str:
                return s.replace("%", "%%").replace("\\", "\\\\")

            cmd = [
                "convert",
                "-size", "1200x630", "xc:#e7e6e0",
            ]
            # Subtle archival grid using crisp solid fill rectangles (avoids IM6 stroke state quirks)
            grid_cmds = []
            for gx in range(48, 1200, 48):
                grid_cmds.append(f"rectangle {gx},0 {gx},630")
            for gy in range(48, 630, 48):
                grid_cmds.append(f"rectangle 0,{gy} 1200,{gy}")
            cmd += [
                "-fill", "#d8d7cf", "-stroke", "none",
                "-draw", " ".join(grid_cmds),
                # Outer crisp ink border + editorial paper card + top lime bar
                "-fill", "#141713",
                "-draw", "rectangle 42,42 1158,588",
                "-fill", "#f4f3ee",
                "-draw", "rectangle 44,44 1156,586",
                "-fill", "#b9c82d",
                "-draw", "rectangle 44,44 1156,52",
                # Bottom divider rule
                "-fill", "#c9c8c0",
                "-draw", "rectangle 72,490 1128,491",
                # Kicker
                "-fill", "#4c5049",
                "-font", "DejaVu-Sans-Mono-Bold", "-pointsize", "22",
                "-annotate", "+72+120", im_esc(f"PLAYCHIVE JOURNAL  /  {cat}"),
                # Headline lines
                "-fill", "#141713", "-font", "DejaVu-Sans-Bold", "-pointsize", "52",
            ]
            for idx, line in enumerate(title_lines):
                cmd += ["-annotate", f"+72+{240 + idx * 70}", im_esc(line)]
            # Footer URL & date
            cmd += [
                "-fill", "#4c5049", "-font", "DejaVu-Sans-Mono", "-pointsize", "22",
                "-annotate", "+72+542", im_esc(f"playchive.ir/blog/{slug}/"),
                "-gravity", "NorthEast", "-fill", "#141713",
                "-annotate", "+72+522", im_esc(date_lbl),
                str(png_path),
            ]
            subprocess.run(cmd, check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
            if png_path.exists() and png_path.stat().st_size > 1000:
                return f"assets/blog/og/{slug}.png"
        except Exception:
            pass
    return f"assets/blog/og/{slug}.svg"


# ------------------------------------------------------------------ HTML templates

THEME_BOOT = (
    "<script>(function(){try{var t=localStorage.getItem('retroplay:theme');"
    "if(t!=='light'&&t!=='dark'){t='light'}"
    "document.documentElement.dataset.theme=t;"
    "document.documentElement.style.colorScheme=t;"
    "var m=document.querySelector('meta[name=\"theme-color\"]');"
    "if(m)m.setAttribute('content',t==='dark'?'#10140f':'#e7e6e0')}catch(e){}})();</script>"
)

REDIRECT_BOOT = (
    "<script>if(location.hostname==='mahankenway.github.io')"
    "{location.replace('https://playchive.ir'+location.pathname.replace(/^\\/PlayChive(?=\\/|$)/,'')+location.search+location.hash)}</script>"
)


def page_header_html(lang: str, depth_prefix: str, alt_href: str, active: str = "blog") -> str:
    home = f"{depth_prefix}" if lang == "en" else f"{depth_prefix}fa/"
    blog_home = f"{depth_prefix}blog/" if lang == "en" else f"{depth_prefix}fa/blog/"
    about_href = f"{depth_prefix}about/"
    nav_games = "بازی‌ها" if lang == "fa" else "Games"
    nav_blog = "وبلاگ" if lang == "fa" else "Journal"
    nav_about = "درباره" if lang == "fa" else "About"
    rss_href = f"{depth_prefix}{'fa/' if lang == 'fa' else ''}blog/rss.xml"
    theme_lbl = "تغییر تم" if lang == "fa" else "Toggle theme"
    sub = "مجلهٔ PLAYCHIVE" if lang == "fa" else "THE PLAYABLE JOURNAL"
    en_cls = "is-active" if lang == "en" else ""
    fa_cls = "is-active" if lang == "fa" else ""
    en_href = alt_href if lang == "fa" else f"{depth_prefix}blog/"
    fa_href = alt_href if lang == "en" else f"{depth_prefix}fa/blog/"
    if active == "post":
        en_href = f"{depth_prefix}blog/" if lang == "en" else alt_href
        fa_href = f"{depth_prefix}fa/blog/" if lang == "fa" else alt_href
    return f'''<header class="b-header">
  <div class="b-header-inner">
    <a class="b-brand" href="{e(home)}" aria-label="PLAYCHIVE Home">
      <span class="b-wordmark"><span>PLAY</span><em>CHIVE</em></span>
      <small>{e(sub)}</small>
    </a>
    <nav class="b-nav" aria-label="{"ناوبری اصلی" if lang == "fa" else "Primary navigation"}">
      <a href="{e(home)}">{e(nav_games)}</a>
      <a href="{e(blog_home)}" class="is-active" aria-current="page">{e(nav_blog)}</a>
      <a href="{e(about_href)}">{e(nav_about)}</a>
    </nav>
    <div class="b-tools">
      <a class="b-rss" href="{e(rss_href)}" aria-label="RSS Feed">RSS</a>
      <div class="b-lang" dir="ltr" role="group" aria-label="Language">
        <a href="{e(en_href)}" class="{en_cls}" hreflang="en" lang="en">EN</a>
        <a href="{e(fa_href)}" class="{fa_cls}" hreflang="fa" lang="fa">فا</a>
      </div>
      <button type="button" class="b-theme-btn" id="blog-theme-toggle" aria-label="{e(theme_lbl)}" title="{e(theme_lbl)}">
        <span class="b-theme-dot" aria-hidden="true"></span>
        <span class="b-theme-label" data-label-light="{"روشن" if lang == "fa" else "Light"}" data-label-dark="{"تیره" if lang == "fa" else "Dark"}">{"روشن" if lang == "fa" else "Light"}</span>
      </button>
    </div>
  </div>
</header>'''


def page_footer_html(lang: str, depth_prefix: str) -> str:
    home = f"{depth_prefix}" if lang == "en" else f"{depth_prefix}fa/"
    blog = f"{depth_prefix}{'fa/' if lang == 'fa' else ''}blog/"
    copy = (
        "PLAYCHIVE — بازی‌ها و اجراگرها متعلق به سازندگان اصلی‌شان هستند."
        if lang == "fa"
        else "PLAYCHIVE — Games and engines remain the property of their creators."
    )
    return f'''<footer class="b-footer">
  <div class="b-footer-inner">
    <span>{e(copy)}</span>
    <div class="b-footer-links">
      <a href="{e(home)}">{"هاب بازی‌ها" if lang == "fa" else "Game hub"}</a>
      <a href="{e(blog)}">{"وبلاگ" if lang == "fa" else "Journal"}</a>
      <a href="{e(blog)}rss.xml">RSS</a>
      <a href="{e(blog)}atom.xml">Atom</a>
      <a href="{e(blog)}mrss.xml">mRSS</a>
      <a href="{e(blog)}feed.json">JSON Feed</a>
      <a href="{e(depth_prefix)}sitemap.txt">sitemap.txt</a>
      <a href="{e(depth_prefix)}llms-blog.txt">llms-blog.txt</a>
      <a href="{e(depth_prefix)}blog/studio/">{"استودیو" if lang == "fa" else "Studio"}</a>
      <a href="{e(depth_prefix)}about/">{"درباره" if lang == "fa" else "About"}</a>
      <a href="{e(depth_prefix)}privacy/">{"حریم خصوصی" if lang == "fa" else "Privacy"}</a>
    </div>
  </div>
</footer>'''


def wrap_page(
    *,
    lang: str,
    title: str,
    description: str,
    canonical: str,
    og_type: str,
    og_image: str,
    depth_prefix: str,
    alt_en: str,
    alt_fa: str,
    json_ld: dict[str, Any],
    header_html: str,
    body_html: str,
    footer_html: str,
    rss_url: str,
    atom_url: str,
    mrss_url: str,
    json_feed_url: str,
    is_article: bool = False,
) -> str:
    dir_attr = "rtl" if lang == "fa" else "ltr"
    locale = "fa_IR" if lang == "fa" else "en_US"
    font_preloads = (
        f'<link rel="preload" as="font" type="font/woff2" crossorigin href="{depth_prefix}assets/fonts/Vazirmatn-Regular.woff2" />\n'
        f'  <link rel="preload" as="font" type="font/woff2" crossorigin href="{depth_prefix}assets/fonts/Vazirmatn-Bold.woff2" />\n'
        if lang == "fa"
        else ""
    )
    progress_rail = '<div class="b-progress" aria-hidden="true"><i id="blog-progress-bar"></i></div>' if is_article else ""
    return f'''<!doctype html>
<html lang="{lang}" dir="{dir_attr}">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />
  <meta name="theme-color" content="#e7e6e0" />
  {THEME_BOOT}
  {REDIRECT_BOOT}
  <title>{e(title)}</title>
  <meta name="description" content="{e(description)}" />
  <link rel="canonical" href="{e(canonical)}" />
  <meta name="robots" content="index,follow,max-image-preview:large,max-snippet:-1,max-video-preview:-1" />
  <link rel="alternate" hreflang="en" href="{e(alt_en)}" />
  <link rel="alternate" hreflang="fa" href="{e(alt_fa)}" />
  <link rel="alternate" hreflang="x-default" href="{e(alt_en)}" />
  <link rel="alternate" type="application/rss+xml" title="PLAYCHIVE Journal RSS ({lang.upper()})" href="{e(rss_url)}" />
  <link rel="alternate" type="application/atom+xml" title="PLAYCHIVE Journal Atom ({lang.upper()})" href="{e(atom_url)}" />
  <link rel="alternate" type="application/rss+xml" title="PLAYCHIVE Journal Media RSS ({lang.upper()})" href="{e(mrss_url)}" />
  <link rel="alternate" type="application/feed+json" title="PLAYCHIVE Journal JSON ({lang.upper()})" href="{e(json_feed_url)}" />
  <link rel="icon" href="{depth_prefix}assets/favicon.ico?v=gamecube-1" type="image/x-icon" />
  {font_preloads}<meta property="og:type" content="{e(og_type)}" />
  <meta property="og:site_name" content="{BRAND}" />
  <meta property="og:locale" content="{locale}" />
  <meta property="og:title" content="{e(title)}" />
  <meta property="og:description" content="{e(description)}" />
  <meta property="og:url" content="{e(canonical)}" />
  <meta property="og:image" content="{e(og_image)}" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="{e(title)}" />
  <meta name="twitter:description" content="{e(description)}" />
  <meta name="twitter:image" content="{e(og_image)}" />
  <link rel="stylesheet" href="{depth_prefix}styles/blog.css?v=3" />
  <script type="application/ld+json">
{json.dumps(json_ld, ensure_ascii=False, indent=2)}
  </script>
</head>
<body class="{'b-is-article' if is_article else 'b-is-index'}">
  {progress_rail}
  {header_html}
  <main class="b-main">
    {body_html}
  </main>
  {footer_html}
  <script src="{depth_prefix}src/blog.js?v=2" defer></script>
</body>
</html>
'''


def render_article_page(
    post: dict[str, Any],
    all_lang_posts: list[dict[str, Any]],
    other_post: dict[str, Any] | None,
    games: dict[str, dict[str, Any]],
) -> str:
    lang = post["lang"]
    slug = post["slug"]
    depth_prefix = "../../" if lang == "en" else "../../../"
    canonical = f"{BASE}/{'fa/' if lang == 'fa' else ''}blog/{slug}/"
    alt_en = f"{BASE}/blog/{slug}/"
    alt_fa = f"{BASE}/fa/blog/{slug}/"
    alt_rel = f"{depth_prefix}fa/blog/{slug}/" if lang == "en" else f"{depth_prefix}blog/{slug}/"
    og_img = f"{BASE}/{post['ogImage']}" if post.get("ogImage") else DEFAULT_OG
    read_lbl = f"{fa_num(post['readMinutes'])} دقیقه مطالعه" if lang == "fa" else f"{post['readMinutes']} min read"
    date_lbl = fmt_date(post["date"], lang)
    updated_lbl = fmt_date(post["updated"], lang)
    blog_root = f"{depth_prefix}{'fa/' if lang == 'fa' else ''}blog/"
    home_url = f"{depth_prefix}{'fa/' if lang == 'fa' else ''}"

    # Helper: pick crisp real game artwork for a post
    def post_games_with_art(p: dict[str, Any]) -> list[dict[str, Any]]:
        res = []
        for gid in (p.get("games") or []):
            g = games.get(gid)
            if g and g.get("artwork") and (ROOT / g["artwork"]).exists():
                res.append(g)
        return res

    cur_idx = next((i for i, p in enumerate(all_lang_posts) if p["slug"] == slug), -1)
    prev_post = all_lang_posts[cur_idx + 1] if 0 <= cur_idx < len(all_lang_posts) - 1 else None
    next_post = all_lang_posts[cur_idx - 1] if cur_idx > 0 else None

    # Hero artwork mosaic (1, 2, or 3 real screenshots)
    hero_games = post_games_with_art(post)[:3]
    hero_figure_html = ""
    if hero_games:
        tiles = []
        for g in hero_games:
            play_href = f"{depth_prefix}{g['publicUrl']}" if g.get("publicUrl") else "#"
            tiles.append(
                f'<a class="b-hero-tile" href="{e(play_href)}" title="{e(g["name"])}">'
                f'<img src="{depth_prefix}{e(g["artwork"])}" alt="{e(g["name"])} screenshot" loading="eager" />'
                f'</a>'
            )
        names_lbl = " · ".join(g["name"] for g in hero_games)
        cap_hint = (
            "برای اجرای مستقیم روی تصویر کلیک کن"
            if lang == "fa"
            else "Click any screenshot to launch directly in your browser"
        )
        hero_figure_html = (
            f'<figure class="b-hero-figure">'
            f'<div class="b-hero-mosaic b-hero-mosaic-{len(hero_games)}">{"".join(tiles)}</div>'
            f'<figcaption class="b-hero-caption"><span>{e(names_lbl)}</span><span>{e(cap_hint)}</span></figcaption>'
            f'</figure>'
        )

    # Related posts (shared games/category)
    my_games = set(post.get("games") or [])
    scored = []
    for p in all_lang_posts:
        if p["slug"] == slug:
            continue
        score = len(my_games & set(p.get("games") or [])) * 3 + (2 if p["category"] == post["category"] else 0)
        scored.append((score, p["date"], p))
    scored.sort(key=lambda x: (x[0], x[1]), reverse=True)
    related = [x[2] for x in scored[:3]]

    # Build HTML fragments
    read_left_lbl = f"{fa_num(post['readMinutes'])} دقیقه باقی" if lang == "fa" else f"{post['readMinutes']} min left"
    toc_html = ""
    if post["toc"]:
        toc_title = "فهرست مطالب" if lang == "fa" else "On this page"
        items = "".join(f'<li><a href="#{e(t["id"])}">{e(t["text"])}</a></li>' for t in post["toc"])
        toc_html = (
            f'<nav class="b-toc" aria-label="{e(toc_title)}">'
            f'<div class="b-toc-head"><p class="b-toc-title">{e(toc_title)}</p>'
            f'<span class="b-toc-left" id="blog-read-left" data-total-minutes="{post["readMinutes"]}">{e(read_left_lbl)}</span></div>'
            f'<ol>{items}</ol></nav>'
        )

    # Sidebar reading comfort controls + quick-launch games
    text_lbl = "اندازهٔ متن" if lang == "fa" else "Text size"
    scale_html = (
        f'<div class="b-side-box">'
        f'<p class="b-toc-title" style="margin-bottom:10px">{e(text_lbl)}</p>'
        f'<div class="b-scale-controls" role="group" aria-label="{e(text_lbl)}">'
        f'<button type="button" data-scale-step="down" aria-label="Decrease text size">A-</button>'
        f'<button type="button" data-scale-step="reset" aria-label="Reset text size">A</button>'
        f'<button type="button" data-scale-step="up" aria-label="Increase text size">A+</button>'
        f'</div></div>'
    )
    side_games_html = ""
    linked_playable = [g for g in post_games_with_art(post) if g.get("playable") and g.get("publicUrl")][:4]
    if linked_playable:
        sg_title = "بازی‌های این مقاله" if lang == "fa" else "Play from this story"
        sg_items = "".join(
            f'<a class="b-side-game" href="{depth_prefix}{e(g["publicUrl"])}">'
            f'<img src="{depth_prefix}{e(g["artwork"])}" alt="" loading="lazy" />'
            f'<span>{e(g["name"])}</span></a>'
            for g in linked_playable
        )
        side_games_html = f'<div class="b-side-box"><p class="b-toc-title" style="margin-bottom:10px">{e(sg_title)}</p><div class="b-side-games">{sg_items}</div></div>'

    takeaway_html = ""
    if post.get("keyTakeaway"):
        kt_lbl = "خلاصهٔ سریع" if lang == "fa" else "Key takeaway"
        takeaway_html = f'<section class="b-takeaway" aria-label="{e(kt_lbl)}"><p class="b-takeaway-label">{e(kt_lbl)}</p><p class="b-takeaway-text">{e(post["keyTakeaway"])}</p></section>'

    faq_html = ""
    faq_ld: dict[str, Any] | None = None
    if post.get("faq"):
        fq_title = "پرسش‌های متداول" if lang == "fa" else "Frequently asked questions"
        fq_items = []
        ld_entities = []
        for item in post["faq"]:
            q, a = item.get("q", "").strip(), item.get("a", "").strip()
            if not q or not a:
                continue
            fq_items.append(f'<details class="b-faq-item"><summary>{e(q)}</summary><p>{e(a)}</p></details>')
            ld_entities.append({
                "@type": "Question",
                "name": q,
                "acceptedAnswer": {"@type": "Answer", "text": a},
            })
        if fq_items:
            faq_html = f'<section class="b-faq" id="faq"><h2>{e(fq_title)}</h2>{"".join(fq_items)}</section>'
            faq_ld = {"@type": "FAQPage", "mainEntity": ld_entities}

    sources_html = ""
    if post.get("sources"):
        sr_title = "منابع و مراجع" if lang == "fa" else "Sources & references"
        sitems = []
        for s in post["sources"]:
            surl = safe_url(str(s.get("url", "")), allow_relative=False)
            slbl = str(s.get("label", surl or "")).strip()
            if surl and slbl:
                sitems.append(f'<li><a href="{e(surl)}" target="_blank" rel="noopener noreferrer">{e(slbl)} ↗</a></li>')
        if sitems:
            sources_html = f'<section class="b-sources"><h2>{e(sr_title)}</h2><ul>{"".join(sitems)}</ul></section>'

    tags_html = ""
    if post.get("tags"):
        sep = '<span aria-hidden="true"> · </span>'
        tags_html = f'<p class="b-tags">{sep.join(f"<span>#{e(t)}</span>" for t in post["tags"])}</p>'

    related_html = ""
    if related:
        rel_title = "ادامهٔ مطالعه" if lang == "fa" else "Keep reading"
        cards = []
        for rp in related:
            rhref = f"{blog_root}{rp['slug']}/"
            r_arts = post_games_with_art(rp)
            r_media = (
                f'<div class="b-related-media"><img src="{depth_prefix}{e(r_arts[0]["artwork"])}" alt="{e(rp["title"])}" loading="lazy" /></div>'
                if r_arts
                else ""
            )
            cards.append(
                f'<a class="b-related-card" href="{e(rhref)}">'
                f'{r_media}'
                f'<div class="b-related-body">'
                f'<span class="b-meta"><span class="b-meta-accent">{e(rp["category"])}</span><span aria-hidden="true">·</span><span>{e(fmt_date(rp["date"], lang))}</span></span>'
                f'<h3>{e(rp["title"])}</h3>'
                f'<p>{e(rp["excerpt"])}</p>'
                f'</div></a>'
            )
        related_html = f'<section class="b-related"><h2>{e(rel_title)}</h2><div class="b-related-grid">{"".join(cards)}</div></section>'

    about_games = [
        {"@type": "VideoGame", "@id": f"{BASE}/{games[g]['publicUrl']}#game", "name": games[g]["name"]}
        for g in (post.get("games") or [])
        if g in games and games[g].get("publicUrl")
    ]
    graph: list[dict[str, Any]] = [
        {
            "@type": "BreadcrumbList",
            "itemListElement": [
                {"@type": "ListItem", "position": 1, "name": BRAND, "item": f"{BASE}/{'fa/' if lang == 'fa' else ''}"},
                {"@type": "ListItem", "position": 2, "name": "وبلاگ" if lang == "fa" else "Journal", "item": f"{BASE}/{'fa/' if lang == 'fa' else ''}blog/"},
                {"@type": "ListItem", "position": 3, "name": post["title"], "item": canonical},
            ],
        },
        {
            "@type": "BlogPosting",
            "@id": f"{canonical}#article",
            "headline": post["title"],
            "description": post["description"],
            "inLanguage": lang,
            "mainEntityOfPage": canonical,
            "url": canonical,
            "image": og_img,
            "datePublished": iso_dt(post["date"]),
            "dateModified": iso_dt(post["updated"]),
            "wordCount": post["wordCount"],
            "timeRequired": f"PT{post['readMinutes']}M",
            "articleSection": post["category"],
            "keywords": ", ".join(post.get("tags") or []),
            "author": {
                "@type": "Person",
                "name": post.get("author", "Mahan Tavakoli"),
                "url": post.get("authorUrl", "https://github.com/MahanKenway"),
            },
            "publisher": {"@id": f"{BASE}/#org"},
            **({"about": about_games} if about_games else {}),
        },
    ]
    if faq_ld:
        graph.append(faq_ld)

    back_lbl = "→ همهٔ مقاله‌ها" if lang == "fa" else "← All articles"
    copy_lbl = "کپی لینک" if lang == "fa" else "Copy link"
    switch_lbl = "English version" if lang == "fa" else "نسخهٔ فارسی"
    updated_line = (
        f' · {"به‌روزرسانی" if lang == "fa" else "Updated"} {e(updated_lbl)}'
        if post["updated"] != post["date"]
        else ""
    )
    switch_link = f'<a class="b-alt-link" href="{e(alt_rel)}" hreflang="{"en" if lang == "fa" else "fa"}">{e(switch_lbl)}</a>' if other_post else ""

    author_name = post.get("author", "Mahan Tavakoli")
    author_bio = (
        "سازندهٔ PLAYCHIVE — گردآورندهٔ بازی‌های کلاسیک و متن‌باز قابل‌اجرا روی مرورگر، بدون نصب و بدون تبلیغ."
        if lang == "fa"
        else "Creator of PLAYCHIVE — curating open-source classics and browser-native engines with zero installs and zero ads."
    )
    author_initials = "MT"
    print_lbl = "چاپ" if lang == "fa" else "Print"

    post_nav_html = ""
    if prev_post or next_post:
        p_link = (
            f'<a href="{e(blog_root + prev_post["slug"] + "/")}"><small>{"→ مقالهٔ قبلی" if lang == "fa" else "← Previous story"}</small><strong>{e(prev_post["title"])}</strong></a>'
            if prev_post
            else "<div></div>"
        )
        n_link = (
            f'<a class="is-next" href="{e(blog_root + next_post["slug"] + "/")}"><small>{"مقالهٔ بعدی ←" if lang == "fa" else "Next story →"}</small><strong>{e(next_post["title"])}</strong></a>'
            if next_post
            else "<div></div>"
        )
        post_nav_html = f'<nav class="b-post-nav" aria-label="{"مقاله‌های مجاور" if lang == "fa" else "Adjacent articles"}">{p_link}{n_link}</nav>'

    body_html = f'''<article class="b-article-shell">
  <nav class="b-breadcrumb" aria-label="Breadcrumb">
    <a href="{e(home_url)}">{BRAND}</a>
    <span aria-hidden="true">/</span>
    <a href="{e(blog_root)}">{"وبلاگ" if lang == "fa" else "Journal"}</a>
    <span aria-hidden="true">/</span>
    <span>{e(post["category"])}</span>
  </nav>
  <header class="b-article-head">
    <p class="b-meta">
      <span class="b-meta-accent">{e(post["category"])}</span>
      <span aria-hidden="true">·</span>
      <time datetime="{e(post["date"])}">{e(date_lbl)}</time>{updated_line}
      <span aria-hidden="true">·</span>
      <span>{e(read_lbl)}</span>
    </p>
    <h1>{e(post["title"])}</h1>
    <p class="b-standfirst">{e(post["excerpt"])}</p>
    <div class="b-byline">
      <div class="b-byline-left">
        <span class="b-monogram" aria-hidden="true">{author_initials}</span>
        <div>
          <strong><a href="{e(post.get('authorUrl', 'https://github.com/MahanKenway'))}" target="_blank" rel="noopener noreferrer">{e(author_name)}</a></strong>
        </div>
      </div>
      <div class="b-byline-actions">
        {switch_link}
        <button type="button" class="b-copy-btn" data-copy-url="{e(canonical)}" data-copied-text="{"کپی شد!" if lang == "fa" else "Copied!"}">{e(copy_lbl)}</button>
        <button type="button" class="b-tool-btn b-print-btn">{e(print_lbl)}</button>
      </div>
    </div>
  </header>
  {hero_figure_html}
  {takeaway_html}
  <div class="b-article-grid">
    <div class="b-prose">
      {post["html"]}
      {faq_html}
      {sources_html}
      {tags_html}
      <div class="b-author-card">
        <span class="b-monogram" aria-hidden="true">{author_initials}</span>
        <div>
          <strong>{e(author_name)}</strong>
          <p>{e(author_bio)}</p>
        </div>
      </div>
      {post_nav_html}
      <p class="b-back-wrap"><a class="b-back-link" href="{e(blog_root)}">{e(back_lbl)}</a></p>
    </div>
    <aside class="b-sidebar">
      {toc_html}
      {side_games_html}
      {scale_html}
    </aside>
  </div>
  {related_html}
</article>'''

    full_title = f"{post['title']} | {BRAND}"
    if len(full_title) > 70:
        full_title = post["title"]
    return wrap_page(
        lang=lang,
        title=full_title,
        description=post["description"],
        canonical=canonical,
        og_type="article",
        og_image=og_img,
        depth_prefix=depth_prefix,
        alt_en=alt_en,
        alt_fa=alt_fa,
        json_ld={"@context": "https://schema.org", "@graph": graph},
        header_html=page_header_html(lang, depth_prefix, alt_rel, active="post"),
        body_html=body_html,
        footer_html=page_footer_html(lang, depth_prefix),
        rss_url=f"{BASE}/{'fa/' if lang == 'fa' else ''}blog/rss.xml",
        atom_url=f"{BASE}/{'fa/' if lang == 'fa' else ''}blog/atom.xml",
        mrss_url=f"{BASE}/{'fa/' if lang == 'fa' else ''}blog/mrss.xml",
        json_feed_url=f"{BASE}/{'fa/' if lang == 'fa' else ''}blog/feed.json",
        is_article=True,
    )


def render_index_page(posts: list[dict[str, Any]], lang: str, gap_count: int, games: dict[str, dict[str, Any]] | None = None) -> str:
    games = games or {}
    depth_prefix = "../" if lang == "en" else "../../"
    canonical = f"{BASE}/{'fa/' if lang == 'fa' else ''}blog/"
    alt_en = f"{BASE}/blog/"
    alt_fa = f"{BASE}/fa/blog/"
    alt_rel = f"{depth_prefix}fa/blog/" if lang == "en" else f"{depth_prefix}blog/"

    def first_game(p: dict[str, Any]) -> dict[str, Any] | None:
        for gid in (p.get("games") or []):
            g = games.get(gid)
            if g and g.get("artwork") and (ROOT / g["artwork"]).exists():
                return g
        return None

    categories = sorted({p["category"] for p in posts})
    featured = next((p for p in posts if p.get("featured")), posts[0] if posts else None)
    others = [p for p in posts if not featured or p["slug"] != featured["slug"]]

    title = (
        "وبلاگ PLAYCHIVE | راهنماها، مقایسه‌ها و داستان بازی‌های متن‌باز"
        if lang == "fa"
        else "PLAYCHIVE Journal | Guides, Comparisons & Open-Source Retro Games"
    )
    desc = (
        "راهنماهای عملی، مقایسه‌های واقعی و یادداشت‌های فنی دربارهٔ بازی‌های کلاسیک و متن‌باز تحت مرورگر روی PLAYCHIVE."
        if lang == "fa"
        else "Practical guides, honest comparisons, and WebAssembly deep dives for classic and open-source browser games on PLAYCHIVE."
    )
    issue_lbl = "شمارهٔ ۰۱ · دسامبر ۲۰۲۶" if lang == "fa" else "ISSUE 01 · DEC 2026"
    hero_h1 = "مجلهٔ بازی‌های متن‌باز." if lang == "fa" else "The Playable Journal."
    hero_p = (
        "راهنماهای عمیق، مقایسه‌های واقعی و یادداشت‌های فنی از پشت‌صحنهٔ موتورهای کلاسیک—همه وصل به بازی‌هایی که همین‌جا در مرورگر اجرا می‌شوند."
        if lang == "fa"
        else "Deep guides, honest comparisons, and engine notes—every story wired straight to games you can play inside your browser."
    )
    all_lbl = "همه" if lang == "fa" else "All"
    search_ph = "جست‌وجو در مقاله‌ها…" if lang == "fa" else "Search stories…"
    latest_lbl = "تازه‌ترین مقاله‌ها" if lang == "fa" else "Latest stories"

    filter_buttons = [f'<button type="button" class="b-filter-btn is-active" data-filter="all">{e(all_lbl)}</button>']
    for cat in categories:
        filter_buttons.append(f'<button type="button" class="b-filter-btn" data-filter="{e(cat)}">{e(cat)}</button>')

    featured_html = ""
    if featured:
        f_href = f"{featured['slug']}/"
        f_read = f"{fa_num(featured['readMinutes'])} دقیقه" if lang == "fa" else f"{featured['readMinutes']} min read"
        fg = first_game(featured)
        fg_art = (
            f'<a class="b-lead-media" href="{e(f_href)}">'
            f'<img src="{depth_prefix}{e(fg["artwork"])}" alt="{e(featured["title"])}" loading="eager" />'
            f'<span class="b-lead-media-cap">{e(fg["name"])}</span></a>'
            if fg
            else f'<a class="b-lead-media" href="{e(f_href)}"></a>'
        )
        f_author = featured.get("author", "Mahan Tavakoli")
        featured_html = (
            f'<article class="b-lead-spread" data-category="{e(featured["category"])}" data-slug="{e(featured["slug"])}">'
            f'{fg_art}'
            f'<div class="b-lead-body">'
            f'<p class="b-meta"><span class="b-meta-accent">{"مقالهٔ ویژه" if lang == "fa" else "Cover story"}</span><span aria-hidden="true">·</span><span>{e(featured["category"])}</span><span aria-hidden="true">·</span><time datetime="{e(featured["date"])}">{e(fmt_date(featured["date"], lang))}</time><span aria-hidden="true">·</span><span>{e(f_read)}</span></p>'
            f'<h2><a href="{e(f_href)}">{e(featured["title"])}</a></h2>'
            f'<p class="b-lead-excerpt">{e(featured["excerpt"])}</p>'
            f'<div class="b-lead-footer">'
            f'<span class="b-author-inline"><span class="b-monogram" aria-hidden="true">MT</span><span>{e(f_author)}</span></span>'
            f'<a class="retro-button retro-button-compact" href="{e(f_href)}">{"خواندن مقاله" if lang == "fa" else "Read story"} <span aria-hidden="true">↗</span></a>'
            f'</div></div></article>'
        )

    cards_html = []
    for p in others:
        r_lbl = f"{fa_num(p['readMinutes'])} دقیقه" if lang == "fa" else f"{p['readMinutes']} min read"
        pg = first_game(p)
        media_html = (
            f'<a class="b-card-media" href="{e(p["slug"])}/">'
            f'<img src="{depth_prefix}{e(pg["artwork"])}" alt="{e(p["title"])}" loading="lazy" />'
            f'</a>'
            if pg
            else ""
        )
        quick_play = (
            f'<a class="b-quick-game" href="{depth_prefix}{e(pg["publicUrl"])}">{"اجرای بازی" if lang == "fa" else "Play"} ↗</a>'
            if pg and pg.get("playable") and pg.get("publicUrl")
            else ""
        )
        cards_html.append(
            f'<article class="b-post-card" data-category="{e(p["category"])}" data-slug="{e(p["slug"])}">'
            f'{media_html}'
            f'<div class="b-card-body">'
            f'<p class="b-meta"><span class="b-meta-accent">{e(p["category"])}</span><span aria-hidden="true">·</span><time datetime="{e(p["date"])}">{e(fmt_date(p["date"], lang))}</time><span aria-hidden="true">·</span><span>{e(r_lbl)}</span></p>'
            f'<h3><a href="{e(p["slug"])}/">{e(p["title"])}</a></h3>'
            f'<p class="b-card-excerpt">{e(p["excerpt"])}</p>'
            f'<div class="b-card-foot">'
            f'<a class="b-read-link" href="{e(p["slug"])}/">{"ادامه مطلب" if lang == "fa" else "Read guide"} <span aria-hidden="true">→</span></a>'
            f'{quick_play}'
            f'</div></div></article>'
        )

    # Playable showcase rail (unique games featured in this issue)
    seen_rail: set[str] = set()
    rail_items = []
    for p in posts:
        for gid in (p.get("games") or []):
            if gid in seen_rail:
                continue
            g = games.get(gid)
            if g and g.get("playable") and g.get("publicUrl") and g.get("artwork") and (ROOT / g["artwork"]).exists():
                seen_rail.add(gid)
                rail_items.append(
                    f'<a class="b-rail-card" href="{depth_prefix}{e(g["publicUrl"])}">'
                    f'<img src="{depth_prefix}{e(g["artwork"])}" alt="" loading="lazy" />'
                    f'<div class="b-rail-info"><strong>{e(g["name"])}</strong><span>{e(g.get("genre", ""))}</span></div>'
                    f'</a>'
                )
            if len(rail_items) >= 8:
                break
        if len(rail_items) >= 8:
            break

    count_lbl = f"{fa_num(len(posts))} مقاله" if lang == "fa" else f"{len(posts)} stories"
    rail_title = "بازی‌های معرفی‌شده در این شماره" if lang == "fa" else "Featured playable games"
    sub_title = "مقاله‌های تازه را از دست نده" if lang == "fa" else "Follow new stories"
    sub_desc = (
        "وبلاگ PLAYCHIVE فید استاندارد RSS و JSON Feed دارد؛ بدون خبرنامهٔ مزاحم و بدون ردیابی."
        if lang == "fa"
        else "Subscribe via standard RSS or JSON Feed—no spam, no popups, no tracking pixels."
    )
    rss_href = f"{depth_prefix}{'fa/' if lang == 'fa' else ''}blog/rss.xml"
    atom_href = f"{depth_prefix}{'fa/' if lang == 'fa' else ''}blog/atom.xml"
    mrss_href = f"{depth_prefix}{'fa/' if lang == 'fa' else ''}blog/mrss.xml"
    json_href = f"{depth_prefix}{'fa/' if lang == 'fa' else ''}blog/feed.json"
    home_href = f"{depth_prefix}{'fa/' if lang == 'fa' else ''}"

    body_html = f'''<section class="b-masthead">
  <div class="b-masthead-bar">
    <span>{e(issue_lbl)}</span>
    <span>{e(count_lbl)} · {"رایگان و بدون تبلیغ" if lang == "fa" else "OPEN ARCHIVE · AD-FREE"}</span>
  </div>
  <div class="b-masthead-grid">
    <h1>{e(hero_h1)}</h1>
    <p class="b-masthead-lead">{e(hero_p)}</p>
  </div>
</section>
{featured_html}
<div class="b-section-head">
  <h2>{e(latest_lbl)}</h2>
</div>
<section class="b-controls" aria-label="{"فیلتر و جست‌وجو" if lang == "fa" else "Filter and search"}">
  <div class="b-filters" role="tablist">{"".join(filter_buttons)}</div>
  <label class="b-search">
    <span class="sr-only">{e(search_ph)}</span>
    <input type="search" id="blog-search-input" data-search-index="{depth_prefix}data/blog-search-{lang}.json" placeholder="{e(search_ph)}" autocomplete="off" />
  </label>
</section>
<section class="b-post-grid" id="blog-post-grid" aria-live="polite">
  {"".join(cards_html)}
</section>
<p class="b-empty" id="blog-empty" hidden>{"مقاله‌ای با این جست‌وجو پیدا نشد." if lang == "fa" else "No matching articles found."}</p>
<section class="b-play-rail">
  <div class="b-section-head">
    <h2>{e(rail_title)}</h2>
    <a class="b-quick-game" href="{e(home_href)}">{"مشاهدهٔ همهٔ بازی‌ها" if lang == "fa" else "Browse full catalog"} ↗</a>
  </div>
  <div class="b-rail-grid">{"".join(rail_items)}</div>
</section>
<section class="b-subscribe-band">
  <div>
    <h2>{e(sub_title)}</h2>
    <p>{e(sub_desc)}</p>
  </div>
  <div class="b-subscribe-actions">
    <a class="retro-button retro-button-compact" href="{e(rss_href)}">RSS 2.0</a>
    <a class="retro-button retro-button-ghost retro-button-compact" href="{e(atom_href)}">Atom 1.0</a>
    <a class="retro-button retro-button-ghost retro-button-compact" href="{e(mrss_href)}">mRSS</a>
    <a class="retro-button retro-button-ghost retro-button-compact" href="{e(json_href)}">JSON Feed</a>
  </div>
</section>'''

    json_ld = {
        "@context": "https://schema.org",
        "@graph": [
            {
                "@type": "CollectionPage",
                "@id": f"{canonical}#page",
                "url": canonical,
                "name": title,
                "description": desc,
                "inLanguage": lang,
                "isPartOf": {"@id": f"{BASE}/#website"},
                "publisher": {"@id": f"{BASE}/#org"},
            },
            {
                "@type": "Blog",
                "@id": f"{canonical}#blog",
                "name": "PLAYCHIVE Journal" if lang == "en" else "وبلاگ PLAYCHIVE",
                "url": canonical,
                "inLanguage": lang,
                "publisher": {"@id": f"{BASE}/#org"},
                "blogPost": [
                    {
                        "@type": "BlogPosting",
                        "headline": p["title"],
                        "url": f"{canonical}{p['slug']}/",
                        "datePublished": iso_dt(p["date"]),
                        "inLanguage": lang,
                    }
                    for p in posts
                ],
            },
        ],
    }

    return wrap_page(
        lang=lang,
        title=title,
        description=desc,
        canonical=canonical,
        og_type="website",
        og_image=DEFAULT_OG,
        depth_prefix=depth_prefix,
        alt_en=alt_en,
        alt_fa=alt_fa,
        json_ld=json_ld,
        header_html=page_header_html(lang, depth_prefix, alt_rel, active="index"),
        body_html=body_html,
        footer_html=page_footer_html(lang, depth_prefix),
        rss_url=f"{BASE}/{'fa/' if lang == 'fa' else ''}blog/rss.xml",
        atom_url=f"{BASE}/{'fa/' if lang == 'fa' else ''}blog/atom.xml",
        mrss_url=f"{BASE}/{'fa/' if lang == 'fa' else ''}blog/mrss.xml",
        json_feed_url=f"{BASE}/{'fa/' if lang == 'fa' else ''}blog/feed.json",
        is_article=False,
    )


# ------------------------------------------------------------------ Feeds, sitemap, markdown, llms

def _media_meta(rel_path: str) -> dict[str, Any] | None:
    """Inspect a local image asset and return URL, MIME type, byte length, and dimensions."""
    fp = ROOT / rel_path
    if not fp.is_file():
        return None
    ext = fp.suffix.lower()
    mime = {
        ".png": "image/png",
        ".jpg": "image/jpeg",
        ".jpeg": "image/jpeg",
        ".webp": "image/webp",
        ".svg": "image/svg+xml",
    }.get(ext, "application/octet-stream")
    size = fp.stat().st_size
    width, height = (1200, 630) if "og/" in rel_path else (0, 0)
    return {
        "url": f"{BASE}/{rel_path}",
        "type": mime,
        "size": size,
        "width": width,
        "height": height,
    }


def write_rss(posts: list[dict[str, Any]], lang: str, out_path: Path) -> None:
    prefix = f"{BASE}/{'fa/' if lang == 'fa' else ''}blog"
    items_xml = []
    for p in posts:
        url = f"{prefix}/{p['slug']}/"
        enclosure = ""
        if p.get("ogImage"):
            mm = _media_meta(p["ogImage"])
            if mm:
                enclosure = f'\n    <enclosure url="{e(mm["url"])}" length="{mm["size"]}" type="{e(mm["type"])}"/>'
        items_xml.append(
            f"  <item>\n"
            f"    <title>{e(p['title'])}</title>\n"
            f"    <link>{e(url)}</link>\n"
            f"    <guid isPermaLink=\"true\">{e(url)}</guid>\n"
            f"    <pubDate>{rfc822(p['date'])}</pubDate>\n"
            f"    <category>{e(p['category'])}</category>\n"
            f"    <description>{e(p['description'])}</description>{enclosure}\n"
            f"  </item>"
        )
    latest_date = max((p["updated"] for p in posts), default="2026-12-25")
    title = "PLAYCHIVE Journal (EN)" if lang == "en" else "وبلاگ PLAYCHIVE (فارسی)"
    desc = (
        "Guides, comparisons and engine notes from PLAYCHIVE."
        if lang == "en"
        else "راهنماها، مقایسه‌ها و یادداشت‌های فنی دربارهٔ بازی‌های مرورگری PLAYCHIVE."
    )
    xml = (
        '<?xml version="1.0" encoding="UTF-8"?>\n'
        '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">\n'
        "<channel>\n"
        f"  <title>{e(title)}</title>\n"
        f"  <link>{e(prefix)}/</link>\n"
        f'  <atom:link href="{e(prefix)}/rss.xml" rel="self" type="application/rss+xml"/>\n'
        f"  <language>{lang}</language>\n"
        f"  <lastBuildDate>{rfc822(latest_date)}</lastBuildDate>\n"
        f"  <description>{e(desc)}</description>\n"
        + "\n".join(items_xml)
        + "\n</channel>\n</rss>\n"
    )
    out_path.parent.mkdir(parents=True, exist_ok=True)
    out_path.write_text(xml, encoding="utf-8")


def write_atom(posts: list[dict[str, Any]], lang: str, out_path: Path) -> None:
    """RFC 4287 Atom 1.0 feed (supersedes deprecated Atom 0.3)."""
    prefix = f"{BASE}/{'fa/' if lang == 'fa' else ''}blog"
    latest_date = max((p["updated"] for p in posts), default="2026-12-25")
    title = "PLAYCHIVE Journal" if lang == "en" else "وبلاگ PLAYCHIVE"
    subtitle = (
        "Bilingual guides, engine comparisons, and retro web gaming deep dives from PLAYCHIVE."
        if lang == "en"
        else "راهنماها، مقایسه‌ها و بررسی فنی بازی‌های مرورگری و متن‌باز در PLAYCHIVE."
    )
    entries_xml = []
    for p in posts:
        url = f"{prefix}/{p['slug']}/"
        author = p.get("author", "Mahan Tavakoli")
        cats = [f'    <category term="{e(p["category"])}" label="{e(p["category"])}"/>']
        for tag in (p.get("tags") or []):
            cats.append(f'    <category term="{e(str(tag))}"/>')
        enclosure = ""
        if p.get("ogImage"):
            mm = _media_meta(p["ogImage"])
            if mm:
                enclosure = (
                    f'\n    <link rel="enclosure" type="{e(mm["type"])}" '
                    f'length="{mm["size"]}" href="{e(mm["url"])}"/>'
                )
        content_html = p.get("html") or f"<p>{e(p['description'])}</p>"
        entries_xml.append(
            f"  <entry>\n"
            f"    <id>{e(url)}</id>\n"
            f"    <title>{e(p['title'])}</title>\n"
            f'    <link rel="alternate" type="text/html" hreflang="{lang}" href="{e(url)}"/>{enclosure}\n'
            f"    <published>{iso_dt(p['date'])}</published>\n"
            f"    <updated>{iso_dt(p['updated'])}</updated>\n"
            f"    <author><name>{e(author)}</name><uri>{BASE}/about/</uri></author>\n"
            + "\n".join(cats)
            + f'\n    <summary type="text">{e(p["description"])}</summary>\n'
            f'    <content type="html">{e(content_html)}</content>\n'
            f"  </entry>"
        )
    xml = (
        '<?xml version="1.0" encoding="UTF-8"?>\n'
        f'<feed xmlns="http://www.w3.org/2005/Atom" xml:lang="{lang}">\n'
        f"  <id>{e(prefix)}/</id>\n"
        f"  <title>{e(title)}</title>\n"
        f"  <subtitle>{e(subtitle)}</subtitle>\n"
        f"  <updated>{iso_dt(latest_date)}</updated>\n"
        f'  <link rel="self" type="application/atom+xml" href="{e(prefix)}/atom.xml"/>\n'
        f'  <link rel="alternate" type="text/html" hreflang="{lang}" href="{e(prefix)}/"/>\n'
        f"  <author><name>Mahan Tavakoli</name><uri>{BASE}/about/</uri></author>\n"
        f"  <rights>{e('© 2026 PLAYCHIVE. Games and engines remain the property of their creators.')}</rights>\n"
        f"  <icon>{BASE}/assets/icon-192.png</icon>\n"
        f"  <logo>{e(DEFAULT_OG)}</logo>\n"
        + "\n".join(entries_xml)
        + "\n</feed>\n"
    )
    out_path.parent.mkdir(parents=True, exist_ok=True)
    out_path.write_text(xml, encoding="utf-8")


def write_mrss(
    posts: list[dict[str, Any]],
    lang: str,
    out_path: Path,
    games: dict[str, dict[str, Any]] | None = None,
) -> None:
    """Yahoo Media RSS (mRSS 1.5.1) feed enriched with cover images and referenced game screenshots."""
    games = games or {}
    prefix = f"{BASE}/{'fa/' if lang == 'fa' else ''}blog"
    latest_date = max((p["updated"] for p in posts), default="2026-12-25")
    title = "PLAYCHIVE Journal Media RSS (EN)" if lang == "en" else "فید تصویری وبلاگ PLAYCHIVE (فارسی)"
    desc = (
        "Media RSS 1.5.1 feed with article cover cards and playable game screenshots from PLAYCHIVE."
        if lang == "en"
        else "فید Media RSS 1.5.1 شامل تصویرهای کاور مقاله‌ها و اسکرین‌شات بازی‌های PLAYCHIVE."
    )
    items_xml = []
    for p in posts:
        url = f"{prefix}/{p['slug']}/"
        author = p.get("author", "Mahan Tavakoli")
        tags_str = ", ".join(str(t) for t in (p.get("tags") or []))
        media_blocks = []
        if p.get("ogImage"):
            mm = _media_meta(p["ogImage"])
            if mm:
                dim = f' width="{mm["width"]}" height="{mm["height"]}"' if mm["width"] and mm["height"] else ""
                media_blocks.append(
                    f'    <media:content url="{e(mm["url"])}" fileSize="{mm["size"]}" type="{e(mm["type"])}" medium="image"{dim}>\n'
                    f'      <media:title type="plain">{e(p["title"])}</media:title>\n'
                    f'      <media:description type="plain">{e(p["description"])}</media:description>\n'
                    f'      <media:thumbnail url="{e(mm["url"])}"{dim}/>\n'
                    f'      <media:credit role="author">{e(author)}</media:credit>\n'
                    + (f'      <media:keywords>{e(tags_str)}</media:keywords>\n' if tags_str else "")
                    + '    </media:content>'
                )
        for gid in (p.get("games") or [])[:3]:
            g = games.get(gid)
            if not g:
                continue
            art = g.get("artwork") or ""
            if art and not art.startswith("http"):
                gmm = _media_meta(art)
                if gmm:
                    media_blocks.append(
                        f'    <media:content url="{e(gmm["url"])}" fileSize="{gmm["size"]}" type="{e(gmm["type"])}" medium="image">\n'
                        f'      <media:title type="plain">{e(g["name"])}</media:title>\n'
                        f'      <media:description type="plain">{e(g.get("tagline") or g["name"])}</media:description>\n'
                        f'      <media:thumbnail url="{e(gmm["url"])}"/>\n'
                        f'    </media:content>'
                    )
        items_xml.append(
            f"  <item>\n"
            f"    <title>{e(p['title'])}</title>\n"
            f"    <link>{e(url)}</link>\n"
            f'    <guid isPermaLink="true">{e(url)}</guid>\n'
            f"    <pubDate>{rfc822(p['date'])}</pubDate>\n"
            f"    <dc:creator>{e(author)}</dc:creator>\n"
            f"    <category>{e(p['category'])}</category>\n"
            f"    <description>{e(p['description'])}</description>\n"
            + "\n".join(media_blocks)
            + "\n  </item>"
        )
    xml = (
        '<?xml version="1.0" encoding="UTF-8"?>\n'
        '<rss version="2.0" '
        'xmlns:atom="http://www.w3.org/2005/Atom" '
        'xmlns:dc="http://purl.org/dc/elements/1.1/" '
        'xmlns:media="http://search.yahoo.com/mrss/">\n'
        "<channel>\n"
        f"  <title>{e(title)}</title>\n"
        f"  <link>{e(prefix)}/</link>\n"
        f'  <atom:link href="{e(prefix)}/mrss.xml" rel="self" type="application/rss+xml"/>\n'
        f"  <language>{lang}</language>\n"
        f"  <lastBuildDate>{rfc822(latest_date)}</lastBuildDate>\n"
        f"  <description>{e(desc)}</description>\n"
        + "\n".join(items_xml)
        + "\n</channel>\n</rss>\n"
    )
    out_path.parent.mkdir(parents=True, exist_ok=True)
    out_path.write_text(xml, encoding="utf-8")


def write_json_feed(posts: list[dict[str, Any]], lang: str, out_path: Path) -> None:
    prefix = f"{BASE}/{'fa/' if lang == 'fa' else ''}blog"
    feed = {
        "version": "https://jsonfeed.org/version/1.1",
        "title": "PLAYCHIVE Journal" if lang == "en" else "وبلاگ PLAYCHIVE",
        "home_page_url": f"{prefix}/",
        "feed_url": f"{prefix}/feed.json",
        "language": lang,
        "items": [
            {
                "id": f"{prefix}/{p['slug']}/",
                "url": f"{prefix}/{p['slug']}/",
                "title": p["title"],
                "summary": p["description"],
                "date_published": iso_dt(p["date"]),
                "date_modified": iso_dt(p["updated"]),
                "authors": [{"name": p.get("author", "Mahan Tavakoli")}],
                "tags": p.get("tags") or [],
            }
            for p in posts
        ],
    }
    out_path.write_text(json.dumps(feed, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


def write_sitemap_blog(en_posts: list[dict[str, Any]], fa_posts: list[dict[str, Any]]) -> None:
    fa_by_slug = {p["slug"]: p for p in fa_posts}
    en_by_slug = {p["slug"]: p for p in en_posts}
    all_slugs = sorted(set(en_by_slug) | set(fa_by_slug))

    latest_en = max((p["updated"] for p in en_posts), default="2026-12-18")
    latest_fa = max((p["updated"] for p in fa_posts), default="2026-12-18")

    urls = [
        f'  <url><loc>{BASE}/blog/</loc><lastmod>{latest_en}</lastmod>'
        f'<xhtml:link rel="alternate" hreflang="en" href="{BASE}/blog/"/>'
        f'<xhtml:link rel="alternate" hreflang="fa" href="{BASE}/fa/blog/"/>'
        f'<xhtml:link rel="alternate" hreflang="x-default" href="{BASE}/blog/"/></url>',
        f'  <url><loc>{BASE}/fa/blog/</loc><lastmod>{latest_fa}</lastmod>'
        f'<xhtml:link rel="alternate" hreflang="en" href="{BASE}/blog/"/>'
        f'<xhtml:link rel="alternate" hreflang="fa" href="{BASE}/fa/blog/"/>'
        f'<xhtml:link rel="alternate" hreflang="x-default" href="{BASE}/blog/"/></url>',
    ]
    for slug in all_slugs:
        ep = en_by_slug.get(slug)
        fp = fa_by_slug.get(slug)
        alts = []
        if ep:
            alts.append(f'<xhtml:link rel="alternate" hreflang="en" href="{BASE}/blog/{slug}/"/>')
        if fp:
            alts.append(f'<xhtml:link rel="alternate" hreflang="fa" href="{BASE}/fa/blog/{slug}/"/>')
        if ep:
            alts.append(f'<xhtml:link rel="alternate" hreflang="x-default" href="{BASE}/blog/{slug}/"/>')
        alt_str = "".join(alts)
        if ep:
            urls.append(f'  <url><loc>{BASE}/blog/{slug}/</loc><lastmod>{ep["updated"]}</lastmod>{alt_str}</url>')
        if fp:
            urls.append(f'  <url><loc>{BASE}/fa/blog/{slug}/</loc><lastmod>{fp["updated"]}</lastmod>{alt_str}</url>')

    xml = (
        '<?xml version="1.0" encoding="UTF-8"?>\n'
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" '
        'xmlns:xhtml="http://www.w3.org/1999/xhtml">\n'
        + "\n".join(urls)
        + "\n</urlset>\n"
    )
    (ROOT / "sitemap-blog.xml").write_text(xml, encoding="utf-8")


def write_llms_blog(en_posts: list[dict[str, Any]], fa_posts: list[dict[str, Any]], gaps: list[dict[str, str]]) -> None:
    lines = [
        "# PLAYCHIVE Journal",
        "",
        "> Bilingual guides, comparisons, and engine architecture notes connected directly to real playable browser games on PLAYCHIVE.",
        "",
        "## English articles",
        "",
    ]
    for p in en_posts:
        lines.append(f"- [{p['title']}]({BASE}/blog/{p['slug']}/): {p['description']}")
    lines.extend(["", "## Persian articles (فارسی)", ""])
    for p in fa_posts:
        lines.append(f"- [{p['title']}]({BASE}/fa/blog/{p['slug']}/): {p['description']}")
    lines.extend([
        "",
        "## Feeds & indexes",
        "",
        f"- [English RSS 2.0]({BASE}/blog/rss.xml)",
        f"- [Persian RSS 2.0]({BASE}/fa/blog/rss.xml)",
        f"- [English Atom 1.0]({BASE}/blog/atom.xml)",
        f"- [Persian Atom 1.0]({BASE}/fa/blog/atom.xml)",
        f"- [English Media RSS (mRSS 1.5.1)]({BASE}/blog/mrss.xml)",
        f"- [Persian Media RSS (mRSS 1.5.1)]({BASE}/fa/blog/mrss.xml)",
        f"- [English JSON Feed 1.1]({BASE}/blog/feed.json)",
        f"- [Persian JSON Feed 1.1]({BASE}/fa/blog/feed.json)",
        f"- [Sitemap Index XML]({BASE}/sitemap-index.xml)",
        f"- [Blog Sitemap XML]({BASE}/sitemap-blog.xml)",
        f"- [Plain-text Sitemap]({BASE}/sitemap.txt)",
        f"- [Machine index JSON]({BASE}/data/blog-index.json)",
        "",
        "## Topic gaps (playable games without a dedicated guide yet)",
        "",
    ])
    for g in gaps[:20]:
        lines.append(f"- `{g['id']}` — {g['name']} ({g['genre']})")
    lines.append("")
    (ROOT / "llms-blog.txt").write_text("\n".join(lines), encoding="utf-8")


def write_cue_setup_md(en_posts: list[dict[str, Any]], fa_posts: list[dict[str, Any]], gaps: list[dict[str, str]]) -> None:
    """Write a single zero-secret self-onboarding link Cue AI can fetch to configure itself."""
    existing = ", ".join(f"`{p['slug']}`" for p in en_posts) or "(none yet)"
    gap_lines = "\n".join(f"- `{g['id']}` — {g['name']} ({g['genre']})" for g in gaps[:24]) or "- All playable games covered!"
    content = f"""# PLAYCHIVE Journal — One-Link Setup for Cue AI

Read this document once to self-configure automated bilingual (`en` + `fa`) publishing on **PLAYCHIVE** (`{BASE}`).

> Security notice: This file intentionally contains **zero secrets**. Ask the owner (Mahan) to supply `CUE_STUDIO_TOKEN` privately via secret storage—never echo tokens in articles, logs, or public URLs.

## 1. Endpoints you should save

- **MCP Server (read-only discovery):** `{BASE}/mcp`
  - Tools: `suggest_blog_topics`, `search_blog`, `get_blog_post`, `search_games`, `get_game`, `list_genres`
- **Live JSON Setup Manifest:** `{BASE}/api/blog/cue-setup`
- **Studio GUI (for human review & side-by-side EN/FA upload):** `{BASE}/blog/studio/#token=<CUE_STUDIO_TOKEN>`
- **Full-Access Studio API** (requires header `Authorization: Bearer <CUE_STUDIO_TOKEN>`):
  - `GET  {BASE}/api/blog/cue-studio/status` — check connection, capabilities & KV drafts
  - `POST {BASE}/api/blog/cue-studio/publish` — create or update an article (`mode`: `"publish"` | `"draft-pr"` | `"kv"`)
  - `GET  {BASE}/api/blog/cue-studio/draft/<slug>` — load a saved KV draft
  - `DELETE {BASE}/api/blog/cue-studio/draft/<slug>` — delete a saved KV draft
- **Alternative Signed Webhook** (`X-Cue-Signature: sha256=<hex>` using `CUE_WEBHOOK_SECRET`):
  - `POST {BASE}/api/blog/cue-draft`
- **Blog feeds & indexes:** `{BASE}/llms-blog.txt`, `{BASE}/sitemap-blog.xml`, `{BASE}/blog/rss.xml`, `{BASE}/fa/blog/rss.xml`

## 2. One-time checklist for the owner

If `GET {BASE}/api/blog/cue-studio/status` returns `503`, ask the owner to run once:

```bash
openssl rand -hex 32
wrangler secret put CUE_STUDIO_TOKEN     # paste generated token (also save in Cue secrets)
wrangler secret put GITHUB_TOKEN         # GitHub fine-grained PAT (Contents: RW, Pull requests: RW)
wrangler secret put GITHUB_REPO          # "MahanKenway/PlayChive"
```

## 3. Exact workflow for every article

1. Call `{BASE}/mcp` → `suggest_blog_topics` and pick 1 uncovered playable game (or a head-to-head comparison).
2. Call `get_game` for every referenced game ID and `search_blog` to avoid duplicating existing slugs.
3. Verify at least 2 primary upstream `https://` sources (GitHub repo, official docs, standards).
4. Write two **natively authored** versions (never literal machine translation):
   - `en`: crisp, helpful, gamer-to-gamer English.
   - `fa`: natural polished Persian with correct ZWNJ (نیم‌فاصله) and zero robotic phrasing.
5. Embed real PLAYCHIVE components inside Markdown body:
   - `[[game:<id>]]` — inline playable card pulled from `data/games.json`
   - `[[compare:<id1>,<id2>,<id3>]]` — live comparison table pulled from `data/games.json`
6. Check quality rules before submitting:
   - `slug`: lowercase kebab-case, unique
   - `title`: ideally 30–65 chars (EN & FA)
   - `description`: 70–165 chars (EN & FA)
   - `excerpt`: 1–2 engaging sentences for cards
   - `keyTakeaway`: concise BLUF answer (1–2 sentences)
   - `sources`: >= 2 valid `https://` URLs
   - `faq`: 2–4 concise Q&A items
   - Body length: >= 450 words each (avoid filler!)
7. `POST {BASE}/api/blog/cue-studio/publish` with header `Authorization: Bearer <CUE_STUDIO_TOKEN>`.
   - Default to `"mode": "draft-pr"` unless the owner explicitly authorizes `"mode": "publish"` (direct commit to `main`).
8. Verify with `GET {BASE}/api/blog/cue-studio/status`.

## 4. Minimal valid JSON payload

```json
{{
  "slug": "micropolisjs-beginner-city-guide",
  "date": "2026-12-19",
  "games": ["micropolisjs"],
  "featured": false,
  "mode": "draft-pr",
  "en": {{
    "title": "micropolisJS Beginner Guide: Your First Stable City",
    "description": "Learn zoning, power grids, transit budgets, and disaster prep in micropolisJS running directly in your browser on PLAYCHIVE.",
    "excerpt": "Practical starting layout and tax tips so your first classic city actually grows instead of going bankrupt.",
    "category": "Guides",
    "tags": ["strategy", "city-builder", "micropolisjs"],
    "keyTakeaway": "Start with one coal plant, compact R-C-I zones connected by rails instead of roads, and keep taxes near 7%.",
    "sources": [
      {{"label": "micropolisJS on GitHub", "url": "https://github.com/graememcc/micropolisJS"}}
    ],
    "faq": [
      {{"q": "Is micropolisJS free to play in the browser?", "a": "Yes, it runs locally on PLAYCHIVE with zero downloads."}}
    ],
    "markdown": "## First 10 minutes\\n\\n[[game:micropolisjs]]\\n\\nStart compact..."
  }},
  "fa": {{
    "title": "راهنمای شروع micropolisJS؛ ساخت اولین شهر پایدار",
    "description": "آموزش منطقه‌بندی، برق‌رسانی، بودجهٔ حمل‌ونقل و کنترل بحران در بازی شهرسازی micropolisJS روی PLAYCHIVE.",
    "excerpt": "چیدمان شروع و نکات مالیاتی که باعث می‌شود اولین شهرت به‌جای ورشکستگی واقعی رشد کند.",
    "category": "راهنماها",
    "tags": ["استراتژی", "شهرسازی", "micropolisjs"],
    "keyTakeaway": "با یک نیروگاه زغال‌سنگ، منطقه‌بندی فشرده و ریل به‌جای جاده شروع کن و مالیات را حدود ۷٪ نگه دار.",
    "sources": [
      {{"label": "micropolisJS on GitHub", "url": "https://github.com/graememcc/micropolisJS"}}
    ],
    "faq": [
      {{"q": "آیا micropolisJS رایگان است؟", "a": "بله، مستقیم روی مرورگر در PLAYCHIVE بدون دانلود اجرا می‌شود."}}
    ],
    "markdown": "## ۱۰ دقیقهٔ اول\\n\\n[[game:micropolisjs]]\\n\\nفشرده شروع کن..."
  }}
}}
```

## 5. Current published slugs (do not duplicate)

{existing}

## 6. Uncovered playable games (live topic gaps)

{gap_lines}
"""
    (ROOT / "blog" / "cue-setup.md").write_text(content, encoding="utf-8")


def write_md_twins(en_posts: list[dict[str, Any]], fa_posts: list[dict[str, Any]]) -> None:
    for lang, posts in (("en", en_posts), ("fa", fa_posts)):
        md_dir = ROOT / "md" / ("fa/blog" if lang == "fa" else "blog")
        md_dir.mkdir(parents=True, exist_ok=True)
        idx_lines = [f"# {'وبلاگ PLAYCHIVE' if lang == 'fa' else 'PLAYCHIVE Journal'}", ""]
        for p in posts:
            url = f"{BASE}/{'fa/' if lang == 'fa' else ''}blog/{p['slug']}/"
            idx_lines.append(f"- [{p['title']}]({url}) ({p['date']}): {p['description']}")
            clean_body = re.sub(r"\[\[game:([a-z0-9-]+)\]\]", r"(Game card: `\1`)", p["body"])
            clean_body = re.sub(r"\[\[compare:([^\]]+)\]\]", r"(Comparison table: `\1`)", clean_body)
            post_md = (
                f"# {p['title']}\n\n"
                f"> {p['description']}\n\n"
                f"- Canonical: {url}\n"
                f"- Date: {p['date']} (updated {p['updated']})\n"
                f"- Category: {p['category']}\n\n"
                + (f"**Key takeaway:** {p['keyTakeaway']}\n\n" if p.get("keyTakeaway") else "")
                + clean_body
                + "\n"
            )
            slug_md_dir = md_dir / p["slug"]
            slug_md_dir.mkdir(parents=True, exist_ok=True)
            (slug_md_dir / "index.md").write_text(post_md, encoding="utf-8")
            (md_dir / f"{p['slug']}.md").write_text(post_md, encoding="utf-8")
        (md_dir / "index.md").write_text("\n".join(idx_lines) + "\n", encoding="utf-8")


# ------------------------------------------------------------------ main

def load_lang_posts(lang: str, games: dict[str, dict[str, Any]]) -> list[dict[str, Any]]:
    folder = CONTENT_DIR / lang
    if not folder.exists():
        return []
    posts: list[dict[str, Any]] = []
    seen_slugs: set[str] = set()
    for path in sorted(folder.glob("*.md")):
        meta, body = parse_frontmatter(path.read_text(encoding="utf-8"), path)
        if meta.get("draft"):
            continue
        slug = str(meta.get("slug") or path.stem).strip()
        if not SLUG_RE.match(slug):
            raise ValueError(f"{path}: invalid slug {slug!r}")
        if slug in seen_slugs:
            raise ValueError(f"{path}: duplicate slug {slug!r} in {lang}")
        seen_slugs.add(slug)
        for req in ("title", "description", "excerpt", "date", "category"):
            if not str(meta.get(req) or "").strip():
                raise ValueError(f"{path}: missing required frontmatter field {req!r}")
        date_str = str(meta["date"])
        upd_str = str(meta.get("updated") or date_str)
        if not DATE_RE.match(date_str) or not DATE_RE.match(upd_str):
            raise ValueError(f"{path}: dates must be YYYY-MM-DD")
        game_ids = [str(g) for g in (meta.get("games") or [])]
        for gid in game_ids:
            if gid not in games:
                raise ValueError(f"{path}: unknown game id in frontmatter: {gid}")
        depth_prefix = "../../" if lang == "en" else "../../../"
        rendered_html, toc, words = render_markdown(body, games, lang, depth_prefix)
        read_minutes = max(1, math.ceil(words / 190))
        posts.append({
            **meta,
            "slug": slug,
            "lang": lang,
            "date": date_str,
            "updated": upd_str,
            "games": game_ids,
            "tags": [str(t) for t in (meta.get("tags") or [])],
            "body": body,
            "html": rendered_html,
            "toc": toc,
            "wordCount": words,
            "readMinutes": read_minutes,
        })
    posts.sort(key=lambda x: (x["date"], x["slug"]), reverse=True)
    return posts


def main() -> None:
    games = load_games()
    en_posts = load_lang_posts("en", games)
    fa_posts = load_lang_posts("fa", games)

    # Generate OG cards once per English slug (shared cleanly between EN/FA)
    og_dir = ROOT / "assets" / "blog" / "og"
    og_map: dict[str, str] = {}
    for p in en_posts:
        og_map[p["slug"]] = generate_og_card(p, og_dir)
    for p in en_posts + fa_posts:
        p["ogImage"] = og_map.get(p["slug"], "")

    en_by_slug = {p["slug"]: p for p in en_posts}
    fa_by_slug = {p["slug"]: p for p in fa_posts}

    # Build backlink map (gameId -> posts) & topic gaps
    backlinks: dict[str, dict[str, list[dict[str, str]]]] = {}
    covered_games: set[str] = set()
    for p in en_posts + fa_posts:
        for gid in p["games"]:
            covered_games.add(gid)
            backlinks.setdefault(gid, {"en": [], "fa": []})[p["lang"]].append({
                "slug": p["slug"],
                "title": p["title"],
                "url": f"{'fa/' if p['lang'] == 'fa' else ''}blog/{p['slug']}/",
            })

    topic_gaps = [
        {"id": g["id"], "name": g["name"], "genre": g["genre"], "playUrl": g["publicUrl"]}
        for g in games.values()
        if g.get("playable") and g.get("publicUrl") and g["id"] not in covered_games
    ]

    # Clean generated HTML dirs while preserving /blog/studio/ GUI
    for out_root in (ROOT / "blog", ROOT / "fa" / "blog"):
        if out_root.exists():
            for child in list(out_root.iterdir()):
                if out_root == ROOT / "blog" and child.name == "studio":
                    continue
                if child.is_dir():
                    shutil.rmtree(child)
                else:
                    child.unlink()
        out_root.mkdir(parents=True, exist_ok=True)

    # Render EN + FA index & article HTML
    (ROOT / "blog" / "index.html").write_text(render_index_page(en_posts, "en", len(topic_gaps), games), encoding="utf-8")
    (ROOT / "fa" / "blog" / "index.html").write_text(render_index_page(fa_posts, "fa", len(topic_gaps), games), encoding="utf-8")

    for p in en_posts:
        d = ROOT / "blog" / p["slug"]
        d.mkdir(parents=True, exist_ok=True)
        (d / "index.html").write_text(render_article_page(p, en_posts, fa_by_slug.get(p["slug"]), games), encoding="utf-8")

    for p in fa_posts:
        d = ROOT / "fa" / "blog" / p["slug"]
        d.mkdir(parents=True, exist_ok=True)
        (d / "index.html").write_text(render_article_page(p, fa_posts, en_by_slug.get(p["slug"]), games), encoding="utf-8")

    # Feeds, sitemap, llms, markdown twins
    write_rss(en_posts, "en", ROOT / "blog" / "rss.xml")
    write_rss(fa_posts, "fa", ROOT / "fa" / "blog" / "rss.xml")
    write_atom(en_posts, "en", ROOT / "blog" / "atom.xml")
    write_atom(fa_posts, "fa", ROOT / "fa" / "blog" / "atom.xml")
    write_mrss(en_posts, "en", ROOT / "blog" / "mrss.xml", games)
    write_mrss(fa_posts, "fa", ROOT / "fa" / "blog" / "mrss.xml", games)
    write_json_feed(en_posts, "en", ROOT / "blog" / "feed.json")
    write_json_feed(fa_posts, "fa", ROOT / "fa" / "blog" / "feed.json")
    write_sitemap_blog(en_posts, fa_posts)
    write_llms_blog(en_posts, fa_posts, topic_gaps)
    write_cue_setup_md(en_posts, fa_posts, topic_gaps)
    write_md_twins(en_posts, fa_posts)

    # Machine-readable blog index (bundled by worker/mcp.ts!)
    compact = lambda p: {
        "slug": p["slug"],
        "lang": p["lang"],
        "title": p["title"],
        "description": p["description"],
        "excerpt": p["excerpt"],
        "date": p["date"],
        "updated": p["updated"],
        "category": p["category"],
        "tags": p["tags"],
        "games": p["games"],
        "wordCount": p["wordCount"],
        "readMinutes": p["readMinutes"],
        "url": f"{BASE}/{'fa/' if p['lang'] == 'fa' else ''}blog/{p['slug']}/",
    }
    blog_index = {
        "schemaVersion": "1.0",
        "generatedAt": max((p["updated"] for p in en_posts + fa_posts), default="2026-12-18"),
        "posts": {"en": [compact(p) for p in en_posts], "fa": [compact(p) for p in fa_posts]},
        "backlinks": backlinks,
        "topicGaps": topic_gaps,
    }
    (DATA_DIR / "blog-index.json").write_text(json.dumps(blog_index, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    # Compact per-language search indexes (zero-dependency Pagefind-style)
    for lang, posts in (("en", en_posts), ("fa", fa_posts)):
        sidx = [
            {
                "slug": p["slug"],
                "title": p["title"],
                "category": p["category"],
                "tags": p["tags"],
                "excerpt": p["excerpt"],
                "text": re.sub(r"\s+", " ", re.sub(r"\[\[[^\]]+\]\]", " ", p["body"]))[:1800],
            }
            for p in posts
        ]
        (DATA_DIR / f"blog-search-{lang}.json").write_text(json.dumps(sidx, ensure_ascii=False) + "\n", encoding="utf-8")

    # Tiny ES module imported by src/catalog.js for automatic backlinks in the Game Detail modal
    (ROOT / "src" / "blog-links.js").write_text(
        "// Auto-generated by scripts/build-blog.py — do not edit manually.\n"
        f"export const BLOG_BACKLINKS = {json.dumps(backlinks, ensure_ascii=False, indent=2)};\n",
        encoding="utf-8",
    )

    print(f"blog built: {len(en_posts)} EN posts, {len(fa_posts)} FA posts, {len(backlinks)} linked games, {len(topic_gaps)} topic gaps")


if __name__ == "__main__":
    main()
