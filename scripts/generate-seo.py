#!/usr/bin/env python3
"""Generate PLAYCHIVE SEO and GEO assets from data/games.json.

What it writes (all idempotent, safe to re-run):
  * managed <head> block + visible "About" section on every playable game page
  * managed <head> block + crawlable static catalog on index.html
  * fa/index.html (Persian landing page, hreflang pair of the hub)
  * sitemap.xml (with images, hreflang alternates, honest lastmod)
  * llms.txt and llms-full.txt
  * agent/catalog.json and the record list in agent/index.html
  * IndexNow key file

Why: GPTBot, ClaudeBot and PerplexityBot do not run JavaScript, and the hub
catalog is rendered by JavaScript. Everything a crawler needs must therefore be
present in the raw HTML.

Usage:  python3 scripts/generate-seo.py [--date YYYY-MM-DD]
Run it after changing data/games.json or any page, then commit the result.
"""
from __future__ import annotations

import argparse
import datetime
import hashlib
import html
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
BASE = "https://playchive.ir"
INDEXNOW_KEY = "130c06551e96f52003eb8c0a4570ee51"
DEFAULT_OG = "assets/og-playchive-1200x630.png"
LOGO = "assets/playchive-icon-512.png"
UPDATED = datetime.date.today().isoformat()
REPO_URL = "https://github.com/MahanKenway/PlayChive"

HEAD_BEGIN = "<!-- seo:begin -->"
HEAD_END = "<!-- seo:end -->"
BODY_BEGIN = "<!-- seo:content:begin -->"
BODY_END = "<!-- seo:content:end -->"

CONTROL_WORDS = {
    "keyboard": "keyboard",
    "touch": "on-screen touch controls",
    "gamepad": "gamepad",
    "fullscreen": "fullscreen mode",
}

FA_GENRE = {
    "Action": "اکشن", "Fantasy shooter": "شوتر فانتزی", "Exploration": "ماجراجویی و کاوش",
    "Strategy": "استراتژی", "Experimental": "تجربی", "Arcade": "آرکید", "Racing": "مسابقه‌ای",
    "3D Racing": "مسابقه‌ای سه‌بعدی", "Physics Maze": "پازل فیزیکی", "Survival": "بقا",
    "Arcade Puzzle": "پازل آرکید", "First-Person Shooter": "شوتر اول‌شخص", "Zombie Survival": "بقا در برابر زامبی", "Dark Fantasy Action": "اکشن فانتزی تاریک", "Harbour Action": "اکشن بندری", "Narrative Exploration": "ماجرایی و کاوشی", "Rock & Gem Action Puzzle": "پازل اکشن", "Rhythm": "ریتم",
    "Horror": "ترسناک", "Sports": "ورزشی",
}
FA_DESC = {
    "blasphemer": "تفنگ را زمین بگذار و با کمان و جادوی کهن وارد یک شوتر فانتزی تاریک شو؛ کامل و آماده روی موتور Chocolate Heretic.",
    "cdogs-sdl": "درها را بشکن و میان باران گلوله بدو؛ اکشن کلاسیک از نمای بالا با کمپین‌های متنوع، دوئل و پشتیبانی کامل از دسته و لمس.",
    "gnu-freedink": "با شمشیر و جادوی آتش وارد دنیای عجیب و پرشوخی Dink Smallwood شو؛ ماجراجویی دوبعدی کامل با سیو روی دستگاه.",
    "opentyrian2000": "جنگنده‌ات را مجهز کن، سپرها را ارتقا بده و دل به موج سفینه‌های دشمن بزن؛ شوتر فضایی محبوب دههٔ نود.",
    "librequake": "پرش‌های سریع در دژهای سنگی و تله‌پورت‌های مرموز؛ شوتر سه‌بعدی تندوتیز با فیزیک کلاسیک موتور Quake.",
    "openttd": "امپراتوری حمل‌ونقلت را بساز؛ از ریل و قطار تا فرودگاه و کشتی، شهرها را به هم وصل کن و شبکه را سودآور نگه دار.",
    "freerct": "ترن‌هوایی طراحی کن، غرفه بگذار و حالِ مهمان‌های شهربازی را خوب نگه دار؛ شبیه‌ساز آزاد و کامل ساخت پارک تفریحی.",
    "neverball": "به‌جای توپ، کل زمین سه‌بعدی زیر پایش را کج کن؛ سکه‌ها را جمع کن و پیش از تمام شدن وقت به خط پایان برس.",
    "armawebtron": "در میدان نئونی با سرعت بالا بران و دیوارهای نورانی بکش تا سه حریف هوش مصنوعی را در ده راند غافلگیر کنی.",
    "tuxracer-js": "با تاکس روی شکم از بیست پیست برفی سرازیر شو، از میان دروازه‌ها بگذر و سر راه شاه‌ماهی جمع کن.",
    "starter-kit-racing": "پشت فرمان کامیونت رالی بنشین و در پیست خاکیِ میان جنگل و پیچ‌های تند، بهترین زمان دور خودت را ثبت کن.",
    "astray": "یک گوی فولادی را در هزارتوهای آجری و تاریک هدایت کن؛ هر خروجی که پیدا کنی، درِ ماز بزرگ‌تری باز می‌شود.",
    "misremember": "در خانه‌ای بگرد که از تکه‌های لرزان خاطره ساخته شده؛ اتاق‌ها را بکاو و برای بستن چشم‌هایت کلید Space را نگه دار.",
    "undertow": "پشت فرمان یدک‌کش بندری در طوفان شبانه بایست؛ بار را قلاب کن، فشار طناب را کنترل کن و حواست به رادیو باشد.",
    "emberhold": "در سلولی بی‌نام بیدار شو، با جاخالی و ضربه‌های سبک و سنگین بجنگ و از دل دژ سنگی تاریک مسیرت را باز کن.",
    "graveyard-shift": "در یک غذاخوریِ بارانی دوام بیاور؛ پنجره‌ها را تخته‌کوب کن، از دیوار اسلحه بخر، برق را وصل کن و موج‌های زامبی را رد کن.",
    "saltline": "در بندری بارانی میان کانتینرها بخز، سه رلهٔ مخابراتی را قطع کن و از دست پهپادها و سگ‌های رباتیک جان سالم به در ببر.",
    "hexgl": "مسابقهٔ ضدجاذبه با WebGL در پیست Cityscape؛ پیچ‌های تند، پدهای شتاب و سرعت خالص مستقیم در مرورگر.",
    "micropolisjs": "محله‌بندی کن، نیروگاه و خط ریل بکش و در برابر آتش‌سوزی و بحران‌ها بودجهٔ شهر را سرپا نگه دار؛ پورت مرورگری شبیه‌ساز کلاسیک شهرسازی سال ۱۹۸۹.",
    "heroine-dusk": "چند روزی است آفتاب نتابیده؛ در دخمه‌های ۱۶ رنگ و تاریک با اسکلت‌ها و جادوگران بجنگ و روشنایی را به سرزمین برگردان.",
    "space-huggers": "پایگاه‌های بیگانه را روی نقشهٔ کاملاً تخریب‌پذیر به آتش بکش و تنهایی یا تا چهار دستهٔ بازی محلی مأموریت‌ها را پاکسازی کن.",
    "tailuge-billiards": "بیلیارد سه‌بعدی با فیزیک واقعی چرخش و برخورد توپ؛ ایت‌بال، ناین‌بال، اسنوکر و کاروم سه‌باند مستقیم در مرورگر.",
    "radius-raid": "از میان ۱۳ نوع دشمن سرسخت لایی بکش، پنج اسلحه و پاورآپ را جمع کن و رکورد جدید بزن؛ شوتر فضایی سریع و خوش‌دست.",
    "rocksndiamonds": "در خاک تونل بزن، الماس‌ها را جمع کن و پیش از ریزش تخته‌سنگ‌ها راه فرارت را باز نگه دار.",
    "beats-into-shapes": "هم‌زمان با ضرب‌آهنگ چهار قطعهٔ اختصاصی، روی سه خط بکوب و شکل‌های نورانی را توی کارگاه بتراش.",
    "2048": "کاشی‌های عدددار را در جدول ۴×۴ بلغزان و جفت‌ها را ادغام کن تا به ۲۰۴۸ برسی؛ هنوز هم همان‌قدر اعتیادآور.",
    "javascript-tetris": "بدون منوی اضافه و معطلی؛ به محض کلیک، قطعه‌های رنگارنگ تتریس روی صفحه سرازیر می‌شوند.",
    "adarkroom": "در اتاقی سرد آتشی روشن کن و ببین چطور یک بازی متنی آرام، کم‌کم به ساخت روستا و سفر در بیابان کشیده می‌شود.",
    "digger-remastered": "زیر زمین تونل بکن، زمردها را بردار و کیسه‌های طلا را روی سر هیولاهایی بینداز که دنبالت‌اند.",
    "ecwolf": "اپیزود اول شیرور Wolfenstein 3D همین‌جا آمادهٔ بازی است؛ اگر فایل قانونی .wl6 یا .sod خودت را هم داری محلی بارگذاری کن.",
    "ancient-aliens": "در سی‌ودو نقشهٔ رنگارنگ و سینث‌ویو پر از بشقاب‌پرنده و معبدهای فضایی بجنگ؛ اجرا با PrBoom+ روی Freedoom Phase 2.",
    "eviternity": "سفری شش‌فصلی در جهان‌های چشم‌نواز با بافت‌های OTEX و نبردهای نفس‌گیر Doom II؛ آماده برای اجرا در مرورگر.",
    "back-to-saturn-x-e1": "بیست‌وهفت مرحلهٔ علمی‌تخیلی و خوش‌ساخت با موسیقی الکترونیک و طراحی کلاسیک Doom II، آماده با PrBoom+ محلی.",
    "pacman-mit": "در دوازده هزارتوی کلاسیک نقطه‌ها را بخور و از دست چهار روح باهوش جاخالی بده؛ سبک و آماده در مرورگر.",
    "marde-ankabooti": "در بازی مرد عنکبوتی (Mard-e Ankabooti) میان آسمان‌خراش‌های شهر تار بزن و تاب بخور؛ اکشن سه‌بعدی با زبان فارسی و انگلیسی، دکمه لمسی گوشی، کیبورد و دسته — رایگان و بدون نصب.",
    "drift": "دریفت (Drift) یک ماشین بازی و دریفت سه‌بعدی با استایل کمیک‌بوک و دود رنگی است؛ سه ماشین، سه میدان و محوطه کانتینری با زبان فارسی و انگلیسی، کنترل لمسی گوشی، کیبورد و دسته — رایگان و بدون نصب.",
}

# --------------------------------------------------------------------------- data

DATA = json.loads((ROOT / "data/games.json").read_text(encoding="utf-8"))
GAMES = DATA["games"]
_BLOG_INDEX_PATH = ROOT / "data/blog-index.json"
BLOG_DATA = json.loads(_BLOG_INDEX_PATH.read_text(encoding="utf-8")) if _BLOG_INDEX_PATH.exists() else {"posts": {"en": [], "fa": []}}
BLOG_POSTS_EN = BLOG_DATA.get("posts", {}).get("en", [])
BLOG_POSTS_FA = BLOG_DATA.get("posts", {}).get("fa", [])


def is_free(g):
    return g["status"].startswith("Free")


def needs_local_data(g):
    return "data local" in g["status"]


def page_exists(g):
    return bool(g.get("runtimeUrl")) and str(g["runtimeUrl"]).endswith(".html") and (ROOT / g["runtimeUrl"]).exists()


PLAYABLE = [g for g in GAMES if g["playable"] and page_exists(g)]
FREE_PLAYABLE = [g for g in PLAYABLE if is_free(g)]


def classify(g):
    if g in PLAYABLE:
        return "play"
    url = g.get("projectUrl") or g.get("publicUrl") or ""
    if url.startswith("http"):
        return "external"
    return "local"


# ------------------------------------------------------------------------ helpers

def esc(s):
    return html.escape(str(s), quote=True)


def jsonld(obj):
    text = json.dumps(obj, ensure_ascii=False, indent=2).replace("</", "<\\/")
    return f'<script type="application/ld+json">\n{text}\n</script>'


_TRAILING_STOP = {"a", "an", "the", "as", "of", "to", "in", "on", "for", "with", "at", "by", "and", "or", "but", "into", "from", "&", "&amp;"}


def _trim_words(text, limit):
    if len(text) <= limit:
        return text.rstrip(",;: ")
    cut = text[: limit - 1].rsplit(" ", 1)[0].rstrip(",;:.—–-& ")
    words = cut.split()
    while len(words) > 4 and words[-1].lower().rstrip(",;:") in _TRAILING_STOP:
        words.pop()
    return " ".join(words).rstrip(",;:.—–-& ")


def first_sentence(text, limit=180):
    text = " ".join(text.split())
    m = re.match(r"(.+?[.!?])(\s|$)", text)
    s = m.group(1) if m else text
    if len(s) > limit:
        s = _trim_words(s, limit) + "."
    return s


def clip(text, limit):
    text = " ".join(text.split())
    if len(text) <= limit:
        return text
    return _trim_words(text, limit) + "."


def url_for(path):
    path = path.lstrip("/")
    return f"{BASE}/{path}" if path else f"{BASE}/"


def image_info(rel):
    p = ROOT / rel
    if not p.exists():
        rel = DEFAULT_OG
        p = ROOT / rel
    w = h = None
    try:
        from PIL import Image  # type: ignore

        with Image.open(p) as im:
            w, h = im.size
    except Exception:
        pass
    return rel, w, h


def controls_phrase(g):
    words = [CONTROL_WORDS.get(c, c) for c in g["controls"]]
    if len(words) > 1:
        return ", ".join(words[:-1]) + " and " + words[-1]
    return words[0] if words else "keyboard"


def game_title(g):
    if g["id"] == "marde-ankabooti":
        return "Play Mard-e Ankabooti (مرد عنکبوتی) Free Online | PLAYCHIVE"
    if g["id"] == "drift":
        return "Play Drift (دریفت) — 3D Comic Drift Car Game | PLAYCHIVE"
    name = g["name"]
    if needs_local_data(g):
        t = f"{name} in Your Browser (WebAssembly Engine) | PLAYCHIVE"
    else:
        t = f"Play {name} Online Free in Your Browser | PLAYCHIVE"
        if len(t) > 64:
            t = f"Play {name} Free in Your Browser | PLAYCHIVE"
        if len(t) > 64:
            t = f"{name}: Play Free in Your Browser | PLAYCHIVE"
    return t


def game_description(g):
    if g["id"] == "marde-ankabooti":
        return "Swing across a 3D city in Mard-e Ankabooti (بازی مرد عنکبوتی / اسپایدرمن). Free browser web-swinging action game with Persian & English UI, no install."
    if g["id"] == "drift":
        return "Slide across three roundabouts in Drift (ماشین بازی دریفت) with comic visuals and painted tire smoke. Free 3D browser game in Persian & English, no install."
    base = first_sentence(g["description"], 110)
    if needs_local_data(g):
        suffix = " Bring your own lawful game data; nothing is uploaded."
    else:
        suffix = " Free to play in your browser, no install or account."
    return clip(base + suffix, 160)


def game_faq(g):
    name, studio, lic = g["name"], g["studio"], g["license"]
    if needs_local_data(g):
        q1 = (f"Is {name} free to play on PLAYCHIVE?",
              f"The {name} engine is free and runs in your browser, but PLAYCHIVE does not distribute the original game "
              f"data. You select your own lawfully obtained files locally and they stay in your browser.")
    else:
        q1 = (f"Is {name} free to play on PLAYCHIVE?",
              f"Yes. {name} runs free in your browser. PLAYCHIVE bundles the engine and the game content it needs, "
              f"distributed under their own open or freeware terms ({lic}). There is no sign-up and no file upload step.")
    q2 = (f"Do I need to install anything to play {name}?",
          f"No. {name} runs directly in a modern desktop or mobile browser such as Chrome, Edge, Firefox or Safari, "
          f"using WebAssembly or HTML5. No account is required.")
    q3 = (f"Can I play {name} on a phone or with a controller?",
          f"PLAYCHIVE supports {controls_phrase(g)}. Where the runtime allows it, phones get PSP-style on-screen "
          f"controls, and desktop browsers accept keyboard, mouse and a connected gamepad.")
    q4 = (f"Who makes {name} and what is its license?",
          f"{name} is developed by {studio}. License and attribution: {lic}. PLAYCHIVE is a non-commercial hub and "
          f"keeps upstream notices with each runtime.")
    return [q1, q2, q3, q4]


def related(g, n=5):
    same = [x for x in PLAYABLE if x is not g and x["genre"] == g["genre"]]
    rest = [x for x in PLAYABLE if x is not g and x not in same]
    idx = PLAYABLE.index(g)
    rest.sort(key=lambda x: (PLAYABLE.index(x) - idx) % len(PLAYABLE))
    return (same + rest)[:n]


def faq_jsonld(qas, lang="en"):
    return {
        "@type": "FAQPage",
        "inLanguage": lang,
        "mainEntity": [
            {"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": a}} for q, a in qas
        ],
    }


ORG_ID = f"{BASE}/#org"
SITE_ID = f"{BASE}/#website"


def organization():
    return {
        "@type": "Organization",
        "@id": ORG_ID,
        "name": "PLAYCHIVE",
        "url": f"{BASE}/",
        "logo": {"@type": "ImageObject", "url": url_for(LOGO), "width": 512, "height": 512},
        "founder": {
            "@type": "Person",
            "name": "Mahan Tavakoli",
            "url": "https://github.com/MahanKenway",
            "sameAs": ["https://github.com/MahanKenway"],
        },
        "sameAs": [REPO_URL],
    }


# ---------------------------------------------------------------- html editing

LEGACY_HEAD = [
    r"[ \t]*<title>.*?</title>[ \t]*\n?",
    r'[ \t]*<meta\s+name="description"[^>]*>[ \t]*\n?',
    r'[ \t]*<link\s+rel="canonical"[^>]*>[ \t]*\n?',
    r'[ \t]*<meta\s+name="robots"[^>]*>[ \t]*\n?',
    r'[ \t]*<meta\s+property="og:[^"]+"[^>]*>[ \t]*\n?',
    r'[ \t]*<meta\s+name="twitter:[^"]+"[^>]*>[ \t]*\n?',
    r'[ \t]*<link\s+rel="alternate"\s+hreflang[^>]*>[ \t]*\n?',
    r'[ \t]*<script type="application/ld\+json">.*?</script>[ \t]*\n?',
]


def apply_head(text, block):
    text = re.sub(re.escape(HEAD_BEGIN) + r".*?" + re.escape(HEAD_END) + r"[ \t]*\n?", "", text, flags=re.S)
    m = re.search(r"<head[^>]*>(.*?)</head>", text, flags=re.S)
    assert m, "no <head>"
    head = m.group(1)
    for pat in LEGACY_HEAD:
        head = re.sub(pat, "", head, flags=re.S)
    head = head.rstrip() + "\n" + block + "\n"
    return text[: m.start(1)] + head + text[m.end(1):]


def apply_body(text, block, marker):
    text = re.sub(re.escape(BODY_BEGIN) + r".*?" + re.escape(BODY_END) + r"[ \t]*\n?", "", text, flags=re.S)
    i = text.rfind(marker)
    assert i != -1, f"no {marker}"
    return text[:i] + BODY_BEGIN + "\n" + block + "\n" + BODY_END + "\n" + text[i:]


def head_block(*, title, desc, path, image, image_alt, extra_ld, locale="en_US", alternates=None, extra_head=""):
    canon = url_for(path)
    img_rel, w, h = image_info(image)
    img = url_for(img_rel)
    lines = [
        HEAD_BEGIN,
        # The GitHub Pages address is not the home of the site: send visitors to playchive.ir, same path.
        "  <script>if(location.hostname==='mahankenway.github.io'){location.replace('https://playchive.ir'+location.pathname.replace(/^\\/PlayChive(?=\\/|$)/,'')+location.search+location.hash)}</script>",
        f"  <title>{esc(title)}</title>",
        f'  <meta name="description" content="{esc(desc)}" />',
        f'  <link rel="canonical" href="{esc(canon)}" />',
        '  <meta name="robots" content="index,follow,max-image-preview:large,max-snippet:-1,max-video-preview:-1" />',
    ]
    for lang, href in (alternates or []):
        lines.append(f'  <link rel="alternate" hreflang="{lang}" href="{esc(href)}" />')
    lines += [
        '  <meta property="og:type" content="website" />',
        '  <meta property="og:site_name" content="PLAYCHIVE" />',
        f'  <meta property="og:locale" content="{locale}" />',
        f'  <meta property="og:title" content="{esc(title)}" />',
        f'  <meta property="og:description" content="{esc(desc)}" />',
        f'  <meta property="og:url" content="{esc(canon)}" />',
        f'  <meta property="og:image" content="{esc(img)}" />',
    ]
    if w and h:
        lines += [f'  <meta property="og:image:width" content="{w}" />', f'  <meta property="og:image:height" content="{h}" />']
    lines += [
        f'  <meta property="og:image:alt" content="{esc(image_alt)}" />',
        '  <meta name="twitter:card" content="summary_large_image" />',
        f'  <meta name="twitter:title" content="{esc(title)}" />',
        f'  <meta name="twitter:description" content="{esc(desc)}" />',
        f'  <meta name="twitter:image" content="{esc(img)}" />',
        f'  <meta name="twitter:image:alt" content="{esc(image_alt)}" />',
    ]
    if extra_head:
        lines.append(extra_head)
    lines.append(jsonld({"@context": "https://schema.org", "@graph": extra_ld}))
    lines.append(HEAD_END)
    return "\n".join(lines)


# ------------------------------------------------------------------ game pages

ABOUT_CSS = (
    "  <style>.seo-about{margin:34px 0 0;padding:20px 22px;border:1px solid rgba(21,24,20,.24);"
    "background:rgba(255,255,251,.5);color:#2b2f29;font:14px/1.65 Arial,sans-serif}"
    ".seo-about h2{margin:0 0 10px;font-size:20px;letter-spacing:-.02em}"
    ".seo-about h3{margin:22px 0 8px;font-size:15px}"
    ".seo-about dl{display:grid;grid-template-columns:max-content 1fr;gap:6px 16px;margin:14px 0}"
    ".seo-about dt{color:#596057;font-weight:700}.seo-about dd{margin:0}"
    ".seo-about details{margin:6px 0;padding:8px 0;border-top:1px solid rgba(21,24,20,.14)}"
    ".seo-about summary{cursor:pointer;font-weight:700}"
    ".seo-about ul{margin:8px 0;padding-left:20px}.seo-about a{color:#385b20}</style>"
)


def game_head(g):
    path = g["runtimeUrl"]
    url = url_for(path)
    title = game_title(g)
    desc = game_description(g)
    img_rel, _, _ = image_info(g["artwork"])
    free = is_free(g)
    game = {
        "@type": "VideoGame",
        "@id": f"{url}#game",
        "name": g["name"],
        "url": url,
        "description": " ".join(g["description"].split()),
        "image": url_for(img_rel),
        "screenshot": url_for(img_rel),
        "genre": g["genre"],
        "gamePlatform": "Web browser",
        "applicationCategory": "Game",
        "operatingSystem": "Any modern web browser",
        "inLanguage": "en",
        "author": {"@type": "Organization", "name": g["studio"]},
        "publisher": {"@id": ORG_ID},
        "isPartOf": {"@id": SITE_ID},
        "mainEntityOfPage": url,
    }
    extra_head = ABOUT_CSS
    if g["id"] == "marde-ankabooti":
        game["alternateName"] = ["مرد عنکبوتی", "بازی مرد عنکبوتی", "Marde Ankabooti", "اسپایدرمن", "Swingverse"]
        game["inLanguage"] = ["en", "fa"]
        game["keywords"] = "مرد عنکبوتی, بازی مرد عنکبوتی, اسپایدرمن, بازی آنلاین بدون نصب, Mard-e Ankabooti, web-swinging 3D game, free browser action game"
        extra_head += '\n  <meta name="keywords" content="مرد عنکبوتی, بازی مرد عنکبوتی, بازی اسپایدرمن, بازی اکشن سه‌بعدی, بازی آنلاین رایگان, Mard-e Ankabooti, web-swinging game, browser action game" />'
    elif g["id"] == "drift":
        game["alternateName"] = ["دریفت", "ماشین بازی", "بازی دریفت", "ماشین بازی دریفت", "Tire Money"]
        game["inLanguage"] = ["en", "fa"]
        game["keywords"] = "ماشین بازی, بازی دریفت, دریفت, ماشین بازی آنلاین, بازی ماشین بدون نصب, drift game, comic drift game, free browser car game"
        extra_head += '\n  <meta name="keywords" content="ماشین بازی, بازی دریفت, دریفت, ماشین بازی آنلاین, بازی ماشین بدون نصب, بازی دریفت گوشی, drift game, Tire Money, free 3D car game" />'
    if free:
        game["isAccessibleForFree"] = True
        game["offers"] = {"@type": "Offer", "price": "0", "priceCurrency": "USD", "availability": "https://schema.org/InStock", "url": url}
    crumbs = {
        "@type": "BreadcrumbList",
        "itemListElement": [
            {"@type": "ListItem", "position": 1, "name": "PLAYCHIVE", "item": f"{BASE}/"},
            {"@type": "ListItem", "position": 2, "name": g["name"], "item": url},
        ],
    }
    graph = [game, crumbs, faq_jsonld(game_faq(g))]
    return head_block(
        title=title, desc=desc, path=path, image=g["artwork"],
        image_alt=f"{g['name']} gameplay in the PLAYCHIVE browser runtime",
        extra_ld=graph, extra_head=extra_head,
    )


def game_body(g):
    name = g["name"]
    faq = game_faq(g)
    facts = [
        ("Genre", g["genre"]),
        ("Developer", g["studio"]),
        ("License", g["license"]),
        ("Runtime", g["runtimeType"]),
        ("Controls", ", ".join(CONTROL_WORDS.get(c, c) for c in g["controls"])),
        ("Content status", g["status"]),
    ]
    parts = [f'<section class="seo-about" aria-labelledby="seo-about-title">', f'<h2 id="seo-about-title">About {esc(name)}</h2>',
             f"<p>{esc(' '.join(g['description'].split()))}</p>", "<dl>"]
    for k, v in facts:
        parts.append(f"<dt>{esc(k)}</dt><dd>{esc(v)}</dd>")
    parts.append("</dl>")
    parts.append(f"<h3>{esc(name)}: frequently asked questions</h3>")
    for q, a in faq:
        parts.append(f"<details><summary>{esc(q)}</summary><p>{esc(a)}</p></details>")
    related_posts = [p for p in BLOG_POSTS_EN if g["id"] in (p.get("games") or [])]
    if related_posts:
        parts.append("<h3>Guides &amp; deep dives</h3><ul>")
        for p in related_posts:
            parts.append(f'<li><a href="{esc(p["url"])}">{esc(p["title"])}</a> — {esc(first_sentence(p["description"], 120))}</li>')
        parts.append("</ul>")
    parts.append("<h3>More playable games on PLAYCHIVE</h3><ul>")
    for r in related(g):
        parts.append(f'<li><a href="{esc(r["runtimeUrl"])}">{esc(r["name"])}</a> ({esc(r["genre"])})</li>')
    parts.append('</ul><p><a href="./">Browse the full PLAYCHIVE catalog</a> · <a href="blog/">PLAYCHIVE Journal</a></p></section>')
    return "\n".join(parts)


def update_game_page(g):
    p = ROOT / g["runtimeUrl"]
    text = p.read_text(encoding="utf-8")
    text = apply_head(text, game_head(g))
    marker = "</main>" if "</main>" in text else "</body>"
    text = apply_body(text, game_body(g), marker)
    p.write_text(text, encoding="utf-8")


# --------------------------------------------------------------------- hub page

HUB_FAQ = [
    ("What is PLAYCHIVE?",
     "PLAYCHIVE is a curated browser arcade for free action, car racing, shooting/FPS, horror & zombie survival, puzzle "
     "and strategy games. WebAssembly and HTML5 runtimes let you play instantly with no install and no account."),
    ("Are the games free and do I need to install anything?",
     "Yes. Playable games bundle the content they need and launch straight in your browser on desktop or phone. "
     "Nothing has to be installed and no account is required. ECWolf also includes Wolfenstein 3D Shareware Episode 1, while registered .wl6 or .sod files remain local-only."),
    ("Can I save only my favorite games for offline play?",
     "Yes. Open Offline Pack at the top of the page to tick only the games you want to save on your device—no need to download the whole archive."),
    ("Does PLAYCHIVE work on phones and with controllers?",
     "Yes. Supported runtimes offer PSP-style touch controls, and desktop browsers accept keyboard, mouse and a gamepad. "
     "Fullscreen is available from each runtime page."),
    ("Where are my saves stored?",
     "Progress is kept in your own browser storage, per game. It never goes to a PLAYCHIVE server, so clearing site data "
     "for the domain also clears your saves."),
    ("Does PLAYCHIVE include commercial games such as the original Doom?",
     "No. PLAYCHIVE does not distribute commercial game data. It bundles free content such as Freedoom, and a separate "
     "local importer lets you load WAD files you own; they stay in your browser session."),
]


def reference_list():
    """Every catalog record that is not a PLAYCHIVE runtime, described honestly.

    External projects keep their own URL and are never given a PLAYCHIVE page, offer or play action.
    """
    refs = [g for g in GAMES if g not in PLAYABLE]
    items = []
    for i, g in enumerate(refs, 1):
        ext = g.get("projectUrl") or g.get("publicUrl") or ""
        kind = ("External project listed for reference; PLAYCHIVE does not host or mirror it."
                if str(ext).startswith("http") else
                "Bundled free content that runs inside the PLAYCHIVE Doom hub." if is_free(g) or g["status"].startswith("Royalty-free") else
                "Catalog entry that needs a legal data file you provide locally; no commercial game data is distributed.")
        node = {"@type": "VideoGame", "name": g["name"], "genre": g["genre"],
                "description": f"{first_sentence(g['description'], 220)} {kind}",
                "author": {"@type": "Organization", "name": g["studio"]}}
        if g.get("artwork") and (ROOT / g["artwork"]).exists():
            node["image"] = url_for(g["artwork"])
        if str(ext).startswith("http"):
            node["url"] = ext
            node["sameAs"] = ext
        else:
            node["url"] = f"{BASE}/#import-title"
        items.append({"@type": "ListItem", "position": i, "item": node})
    return {"@type": "ItemList", "@id": f"{BASE}/#reference-entries",
            "name": "Reference entries in the PLAYCHIVE catalog (not playable on PLAYCHIVE)",
            "numberOfItems": len(items), "itemListElement": items}


def hub_head():
    title = "PLAYCHIVE: Free Browser Games — Car, Shooting & Action"
    desc = ("Play free browser games with no install: car racing, shooting & FPS, 3D web-swinging action, "
            "zombie survival, puzzles and strategy on desktop or phone.")
    items = []
    for i, g in enumerate(PLAYABLE, 1):
        rel, _, _ = image_info(g["artwork"])
        items.append({
            "@type": "ListItem", "position": i, "url": url_for(g["runtimeUrl"]),
            "item": {"@type": "VideoGame", "@id": f"{url_for(g['runtimeUrl'])}#game", "name": g["name"],
                     "url": url_for(g["runtimeUrl"]), "genre": g["genre"], "image": url_for(rel),
                     "gamePlatform": "Web browser", "applicationCategory": "Game"},
        })
    graph = [
        organization(),
        {"@type": "WebSite", "@id": SITE_ID, "name": "PLAYCHIVE", "url": f"{BASE}/", "description": desc,
         "inLanguage": ["en", "fa"], "publisher": {"@id": ORG_ID}},
        {"@type": "CollectionPage", "@id": f"{BASE}/#catalog", "url": f"{BASE}/", "name": title, "description": desc,
         "isPartOf": {"@id": SITE_ID}, "inLanguage": "en", "dateModified": UPDATED,
         "mainEntity": {"@type": "ItemList", "name": "Playable games on PLAYCHIVE", "numberOfItems": len(items),
                        "itemListElement": items}},
        reference_list(),
        faq_jsonld(HUB_FAQ),
    ]
    extra = (
        '  <meta name="keywords" content="free browser games, no install games, car racing games, shooting games, FPS browser games, 3D action games, Mard-e Ankabooti, zombie survival games, puzzle games, strategy games, offline web games" />\n'
        "  <noscript><style>html,body{overflow:auto!important;height:auto!important}.screen{display:none!important}"
        ".seo-static{display:block!important}</style></noscript>"
    )
    return head_block(
        title=title, desc=desc, path="", image=DEFAULT_OG,
        image_alt="PLAYCHIVE free browser games: car racing, shooting, action and puzzles",
        extra_ld=graph, extra_head=extra,
        alternates=[("en", f"{BASE}/"), ("fa", f"{BASE}/fa/"), ("x-default", f"{BASE}/")],
    )


def hub_body():
    out = ['<section id="static-catalog" class="seo-static" aria-label="PLAYCHIVE game catalog">',
           "<h2>PLAYCHIVE: free car racing, shooting, action &amp; puzzle games in your browser</h2>",
           "<p>PLAYCHIVE is a curated browser arcade where you can play free car racing, shooting and FPS games, 3D web-swinging action "
           "(including Mard-e Ankabooti), zombie survival, puzzles and strategy with no install, no account and local saves on your device. "
           'PLAYCHIVE is non-commercial and keeps upstream license notices with every runtime. <a href="fa/">فارسی</a> · <a href="blog/">Journal</a></p>',
           f'<p>Last updated: <time datetime="{UPDATED}">{UPDATED}</time></p>',
           '<h3>Latest guides from the Journal</h3><ul class="seo-link-grid">']
    for p in BLOG_POSTS_EN[:6]:
        out.append(f'<li><a href="{esc(p["url"])}">{esc(p["title"])}</a><br />{esc(first_sentence(p["description"], 120))}</li>')
    out.append('</ul><h3>Play now in your browser</h3><ul class="seo-link-grid">')
    for g in PLAYABLE:
        note = " Requires your own lawful game data." if needs_local_data(g) else ""
        out.append(f'<li><a href="{esc(g["runtimeUrl"])}">{esc(g["name"])}</a> ({esc(g["genre"])}): '
                   f'{esc(first_sentence(g["description"], 140))}{note}</li>')
    out.append("</ul>")
    local = [g for g in GAMES if classify(g) == "local"]
    ext = [g for g in GAMES if classify(g) == "external"]
    out.append("<details><summary>Doom-engine campaigns, local import &amp; external references</summary>")
    out.append("<p>These entries are reference records. Free content (Freedoom, FreeDM, Hacx) is bundled; commercial IWADs are never distributed and must be supplied by you locally.</p><ul>")
    for g in local:
        out.append(f'<li>{esc(g["name"])} ({esc(g["genre"])}): {esc(first_sentence(g["description"], 160))}</li>')
    out.append("</ul><p>External browser projects (link only — not hosted or mirrored by PLAYCHIVE):</p><ul>")
    for g in ext:
        url = g.get("projectUrl") or g.get("publicUrl")
        out.append(f'<li><a href="{esc(url)}" rel="noopener">{esc(g["name"])}</a> ({esc(g["genre"])}): '
                   f'{esc(first_sentence(g["description"], 160))}</li>')
    out.append('</ul></details><h2>Frequently asked questions</h2><div class="seo-faq-list">')
    for q, a in HUB_FAQ:
        out.append(f"<details open><summary>{esc(q)}</summary><p>{esc(a)}</p></details>")
    out.append('</div><h2>For agents and developers</h2><ul class="seo-meta-links">'
               '<li><a href="llms.txt">llms.txt</a></li><li><a href="llms-full.txt">llms-full.txt</a></li>'
               '<li><a href="data/games.json">Catalog JSON</a></li><li><a href="agent/">Agent guide</a></li>'
               '<li><a href="about/">About and contact</a></li><li><a href="sitemap.xml">Sitemap</a></li>'
               '<li><a href="sitemap-blog.xml">Blog sitemap</a></li>'
               f'<li><a href="{REPO_URL}">Source repository</a></li></ul>')
    out.append("</section>")
    return "\n".join(out)


def update_hub():
    p = ROOT / "index.html"
    text = p.read_text(encoding="utf-8")
    text = apply_head(text, hub_head())
    text = apply_body(text, hub_body(), "</main>")
    p.write_text(text, encoding="utf-8")


# ----------------------------------------------------------------- Persian page

FA_FAQ = [
    ("PLAYCHIVE چیست؟",
     "یک سایت بازی آنلاین رایگان و بدون نصب که ماشین بازی، بازی تفنگی و شوتر، بازی مرد عنکبوتی (Mard-e Ankabooti)، "
     "بازی ترسناک و زامبی، فکری و پازل و استراتژی را مستقیم در مرورگر گوشی و کامپیوتر اجرا می‌کند."),
    ("واقعاً رایگان است؟ تبلیغ یا ثبت‌نام ندارد؟",
     "بله. بازی‌های آماده رایگان‌اند و بدون ثبت‌نام، تبلیغ یا خرید درون‌برنامه‌ای اجرا می‌شوند. "
     "ECWolf هم اپیزود اول شیرور Wolfenstein 3D را برای بازی فوری همراه دارد و فایل‌های کامل .wl6 یا .sod به صورت محلی اضافه می‌شوند."),
    ("روی گوشی و با دسته هم کار می‌کند؟",
     "بله. روی گوشی کنترل لمسی به سبک PSP نمایش داده می‌شود و روی کامپیوتر می‌توانی از کیبورد، ماوس یا گیم‌پد "
     "استفاده کنی. حالت تمام‌صفحه هم در همهٔ بازی‌ها هست."),
    ("پیشرفتم کجا ذخیره می‌شود؟",
     "فقط توی مرورگر خودت ذخیره می‌شود و روی هیچ سروری نمی‌رود. اگر داده‌های سایت را از مرورگر پاک کنی، "
     "سیوهای بازی هم پاک می‌شوند."),
    ("بدون اینترنت هم می‌شود بازی کرد؟",
     "بله. دکمهٔ «Offline Pack» بالای صفحه انتخابی است؛ هر بازی‌ای که دوست داری تیک بزن و دانلود کن تا بدون اینترنت هم اجرا شود."),
    ("دووم یا کوییک اصلی هم هست؟",
     "نه. PLAYCHIVE داده‌ی تجاری پخش نمی‌کند. به‌جایش محتوای آزادی مثل Freedoom و LibreQuake را دارد. "
     "اگر فایل WAD قانونی داری می‌توانی محلی واردش کنی و فایل از مرورگرت بیرون نمی‌رود."),
    ("چرا بعضی بازی‌ها دکمهٔ اجرا ندارند؟",
     "بعضی پروژه‌ها فقط به سایت رسمی‌شان لینک شده‌اند، چون کد یا داده‌شان اجازهٔ پخش مجدد ندارد. "
     "این موارد به‌وضوح با برچسب «لینک خارجی» مشخص شده‌اند."),
    ("چطور باگ گزارش بدهم یا بازی پیشنهاد کنم؟",
     "سورس‌کد در گیت‌هاب است و می‌توانی همان‌جا Issue باز کنی. فقط مجوز بازی را هم بنویس تا بتوانیم بررسی کنیم "
     "که امکان گذاشتنش هست یا نه."),
]


FA_DIGITS = str.maketrans("0123456789", "۰۱۲۳۴۵۶۷۸۹")


def fa_num(n):
    return str(n).translate(FA_DIGITS)





FA_REF = {
    "freedoom-phase-1": "چهار اپیزود کامل از اکشن تند و آزاد روی موتور Doom؛ شات‌گان را بردار، پایگاه‌های آلوده را پاک کن و وارد نقشه‌های کلاسیک شو.",
    "freedoom-phase-2": "سی‌ودو مرحلهٔ نفس‌گیر با قوانین Doom II، شات‌گان دولول و دژهای صنعتی؛ هم خودش یک کمپین کامل است، هم پایهٔ نقشه‌های تازه.",
    "freedm": "سی‌ودو میدان فشرده و کلاسیک برای تمرین و گشت‌زنی تک‌نفره در مرورگر؛ اینجا لابی آنلاین یا بات اضافه نشده است.",
    "hacx-1-2": "در بیست‌ویک مأموریت سایبرپانکی با ربات‌های سرکش بجنگ؛ نسخهٔ رایگان و غیرتجاری سال ۱۹۹۷ که آماده روی Freedoom Phase 2 اجرا می‌شود.",
    "adventures-of-square": "یک بازی رنگارنگ و کارتونی با سلاح‌های عجیب و صداگذاری اختصاصی روی موتور GZDoom؛ برای دانلود و اجرا به صفحهٔ رسمی برو.",
    "plutonia": "چالش مشهور و بی‌رحم Final Doom با ۳۲ نقشهٔ فشرده؛ فایل IWAD قانونی خودت را محلی انتخاب کن تا اینجا اجرا شود.",
    "tnt-evilution": "انبارهای صنعتی، مسیرهای بزرگ و صحنه‌های به‌یادماندنی Final Doom؛ نسخهٔ قانونی TNT را از دستگاهت بارگذاری کن و بازی کن.",
    "community-slot": "هر IWAD سازگار را با حداکثر سه PWAD از دستگاه خودت بیاور؛ فایل‌ها همین‌جا توی مرورگر اجرا می‌شوند و جایی آپلود نمی‌شوند.",
    "openresident-research": "پژوهش متن‌باز برای موتور بازی‌های بقا با دوربین ثابت؛ به‌عنوان تست فنی WebGL2 اینجاست و دادهٔ تجاری همراه ندارد.",
    "supertuxkart": "دریفت بکش، بمب پرت کن و در پیست‌های سه‌بعدی رنگارنگ مسابقه بده؛ نسخهٔ کامل و رایگان کامپیوتر را از صفحهٔ رسمی بگیر.",
    "ovz-global-flashpoint": "نسخهٔ آلفای یک شوتر چندنفره که فایل‌هایش را از سرور پروژه می‌گیرد؛ برای آشنایی به سایت اصلی لینک شده است.",
    "surfd-external": "روی رمپ‌های شیب‌دار سر بخور و رکورد زمان بزن؛ بازی سرف مرورگری که مستقیماً روی وب‌سایت Surfd اجرا می‌شود.",
    "webxash-half-life": "اجرای دموهای GoldSrc و فایل‌های قانونی Half-Life در مرورگر از طریق پروژهٔ بیرونی webXash.",
    "pixelsuft-half-life": "پورت دیگری از Xash3D برای اجرای Half-Life در مرورگر که روی میزبان اصلی قرار دارد و به دادهٔ قانونی خودت نیاز دارد.",
    "halo-web-port": "تجربهٔ Halo در مرورگر با خواندن محلی فایل دیسک خودت؛ لینک مستقیم به پروژهٔ مستقل سازنده.",
    "halo-ce-mobile": "پروژهٔ غیررسمی و لمس‌پسند Halo CE روی مرورگر و موبایل که فایل دیسک شخصی خودت را روی میزبان اصلی می‌خواند.",
    "quake-browser-port": "ورود فوری به نبردهای Quake در مرورگر روی سرویس زندهٔ Pieter.com؛ این ورودی مستقیماً به سایت میزبان می‌رود.",
    "quake2-browser-port": "نبرد در پایگاه‌های Stroggos از داخل مرورگر روی میزبان بیرونی Pieter.com؛ اینجا فقط لینک مرجع آن را می‌بینی.",
    "quake3-browser-port": "پرش با راکت و دوئل با ریل‌گان در میدان‌های Quake III Arena؛ اجرا به‌صورت بیرونی در سایت Pieter.com.",
    "rtcw-browser-port": "مأموریت‌های Return to Castle Wolfenstein در مرورگر روی میزبان بیرونی Pieter.com که داده‌هایش را همان‌جا می‌گیرد.",
    "urban-terror-browser-port": "تیراندازی تاکتیکی و سریع Urban Terror در مرورگر روی `ut.pieter.com` (دقت کن این پروژه Unreal Tournament نیست).",
    "gta-vice-city-wasm": "گشت‌وگذار در خیابان‌های آفتابی Vice City داخل مرورگر؛ کافی است در صفحهٔ اصلی پروژه، فایل‌های قانونی خودت را انتخاب کنی.",
    "pes6-web": "فوتبال خاطره‌انگیز PES 6 با امکان بازی آنلاین و ذخیره روی میزبان بیرونی OptiJuegos.",
    "skate3-web-engine": "آزمایش بازسازی موتور Skate 3 با Rust و Bevy روی وب؛ پروژهٔ بیرونی در حال توسعه که فقط به آن لینک داده‌ایم.",
    "diablo-web": "به سیاه‌چال‌های Diablo سر بزن؛ روی صفحهٔ اصلی پروژه می‌توانی بخش رایگان را بازی کنی یا فایل MPQ خودت را بدهی.",
    "webwars": "نبرد نوبتی جوجه‌تیغه‌ها با سلاح‌های خنده‌دار و زمین‌های تخریب‌پذیر در پورت مرورگری WebWars.",
    "openlara": "آکروبات و کاوش مقبره‌های باستانی با ۶۰ فریم در دموی WebGL رسمی OpenLara؛ روی صفحهٔ سازنده می‌توانی مراحل خودت را هم اجرا کنی.",
    "corsixth": "بازسازی متن‌باز موتور کلاسیک Theme Hospital با مجوز MIT؛ برای اجرا همراه با فایل‌های اصلی به صفحهٔ رسمی پروژه برو.",
    "freeciv-web": "از عصر حجر تا فضا تمدن بساز و با رقبا بجنگ؛ نسخهٔ مرورگری Freeciv که به سرورهای اصلی پروژه متکی است.",
    "endless-sky": "تجارت فضایی، نبرد میان ستاره‌ها و ارتقای سفینه در کهکشانی آزاد؛ نسخهٔ کامل را از وب‌سایت رسمی Endless Sky دنبال کن.",
}


def fa_reference_ld():
    items = []
    for i, g in enumerate([g for g in GAMES if g not in PLAYABLE], 1):
        ext = g.get("projectUrl") or g.get("publicUrl") or ""
        node = {"@type": "VideoGame", "name": g["name"], "genre": FA_GENRE.get(g["genre"], g["genre"]),
                "description": FA_REF.get(g["id"], "")}
        if g.get("artwork") and (ROOT / g["artwork"]).exists():
            node["image"] = url_for(g["artwork"])
        if str(ext).startswith("http"):
            node["url"] = ext
            node["sameAs"] = ext
        else:
            node["url"] = f"{BASE}/fa/#import-title"
        items.append({"@type": "ListItem", "position": i, "item": node})
    return {"@type": "ItemList", "@id": f"{BASE}/fa/#reference-entries",
            "name": "ورودی‌های مرجع کاتالوگ PLAYCHIVE (قابل اجرا در PLAYCHIVE نیستند)",
            "numberOfItems": len(items), "itemListElement": items}


def fa_reference_html():
    rows = []
    for g in [g for g in GAMES if g not in PLAYABLE]:
        ext = g.get("projectUrl") or g.get("publicUrl") or ""
        name = f'<span lang="en">{esc(g["name"])}</span>'
        if str(ext).startswith("http"):
            name = f'<a href="{esc(ext)}" rel="noopener" lang="en">{esc(g["name"])}</a>'
        rows.append(f'<li class="ref">{name}: {esc(FA_REF.get(g["id"], ""))}</li>')
    return "\n".join(rows)


def fa_static():
    """Persian twin of the visible catalog, Journal and FAQ block for Persian readers and crawlers."""
    out = ['<section id="static-catalog" class="seo-static" lang="fa" dir="rtl" aria-label="کاتالوگ بازی‌های PLAYCHIVE">',
           "<h2>PLAYCHIVE: ماشین بازی، بازی تفنگی، مرد عنکبوتی و بازی آنلاین بدون نصب</h2>",
           "<p>PLAYCHIVE یک سایت بازی آنلاین رایگان و بدون نصب برای گوشی و کامپیوتر است: از ماشین بازی و مسابقه سه‌بعدی "
           "تا بازی تفنگی و شوتر اول‌شخص، بازی مرد عنکبوتی (اسپایدرمن)، بازی ترسناک و زامبی، فکری و پازل و استراتژی. "
           "بدون ثبت‌نام، با سیو روی دستگاه خودت و امکان دانلود انتخابی برای بازی آفلاین. "
           '<a href="./" lang="en" hreflang="en">English</a> · <a href="fa/blog/">وبلاگ</a></p>',
           f'<p>آخرین به‌روزرسانی: <time datetime="{UPDATED}">{fa_num(UPDATED)}</time></p>',
           '<h3>جدیدترین مقاله‌های مجله</h3><ul class="seo-link-grid">']
    for p in BLOG_POSTS_FA[:6]:
        out.append(f'<li><a href="{esc(p["url"])}">{esc(p["title"])}</a><br />{esc(first_sentence(p["description"], 120))}</li>')
    out.append('</ul><h3>همین حالا بازی کن</h3><ul class="seo-link-grid">')
    for g in PLAYABLE:
        out.append(f'<li><a href="{esc(g["runtimeUrl"])}" lang="en">{esc(g["name"])}</a> '
                   f'({esc(FA_GENRE.get(g["genre"], g["genre"]))}): {esc(FA_DESC.get(g["id"], ""))}</li>')
    out.append("</ul>")
    out.append("<details><summary>لینک‌های مرجع (روی سایت اجرا نمی‌شوند)</summary>"
               "<p>این‌ها داخل PLAYCHIVE اجرا نمی‌شوند؛ یا پروژهٔ بیرونی‌اند و فقط لینک می‌دهیم، یا فایل قانونی خودت را می‌خواهند.</p><ul>")
    out.append(fa_reference_html())
    out.append('</ul></details><h2>پرسش‌های پرتکرار</h2><div class="seo-faq-list">')
    for q, a in FA_FAQ:
        out.append(f"<details open><summary>{esc(q)}</summary><p>{esc(a)}</p></details>")
    out.append("</div></section>")
    return "\n".join(out)


def _pre_translate_fa_html(text):
    """Pre-render key H1/H2 headings and the blog nav link in Persian directly in fa/index.html for crawlers."""
    replacements = [
        (
            '<h1 class="hub-seo-h1">Free browser games — car racing, shooting, action &amp; puzzles with no install.</h1>',
            '<h1 class="hub-seo-h1" data-en-html="Free browser games — car racing, shooting, action &amp; puzzles with no install.">ماشین بازی، بازی تفنگی، مرد عنکبوتی و بازی آنلاین رایگان بدون نصب.</h1>',
        ),
        (
            '<h2 id="genre-nav-title">Choose a lane.<br />Enter a world.</h2>',
            '<h2 id="genre-nav-title" data-en-html="Choose a lane.&lt;br /&gt;Enter a world.">یک مسیر انتخاب کن.<br />وارد بازی شو.</h2>',
        ),
        (
            '<h2 id="catalog-title">Find a world<br />worth entering.</h2>',
            '<h2 id="catalog-title" data-en-html="Find a world&lt;br /&gt;worth entering.">یک جهان پیدا کن<br />که ارزش بازی داشته باشد.</h2>',
        ),
        (
            '<h2 id="import-title">Run the worlds<br />you already own.</h2>',
            '<h2 id="import-title" data-en-html="Run the worlds&lt;br /&gt;you already own.">بازی‌هایی که داری<br />اینجا اجرا کن.</h2>',
        ),
        (
            '<h2 id="library-title">Pinned for later.</h2>',
            '<h2 id="library-title" data-en-html="Pinned for later.">برای بعد نگه داشته‌ای.</h2>',
        ),
        (
            '<h2 id="about-title">Classic worlds.<br />Open paths.</h2>',
            '<h2 id="about-title" data-en-html="Classic worlds.&lt;br /&gt;Open paths.">جهان‌های کلاسیک.<br />مسیرهای باز.</h2>',
        ),
        (
            '<h2 id="ikol-title">Ask <em>Ikol.</em></h2>',
            '<h2 id="ikol-title" data-en-html="Ask &lt;em&gt;Ikol.&lt;/em&gt;">از <em>Ikol</em> بپرس.</h2>',
        ),
        (
            '<h2 id="detail-title">Game title</h2>',
            '<h2 id="detail-title" data-en-html="Game title">نام بازی</h2>',
        ),
        (
            '<h2 id="external-frame-title">External project</h2>',
            '<h2 id="external-frame-title" data-en-html="External project">پروژهٔ بیرونی</h2>',
        ),
        (
            '<h2 id="offline-pack-title">Pick your<br /><em>Offline Pack.</em></h2>',
            '<h2 id="offline-pack-title" data-en-html="Pick your&lt;br /&gt;&lt;em&gt;Offline Pack.&lt;/em&gt;">بازی‌های آفلاین<br /><em>دلخواهت.</em></h2>',
        ),
        # Point the Persian hub nav link directly at the Persian blog hub.
        ('<a class="pc-nav-link" href="blog/">', '<a class="pc-nav-link" href="fa/blog/">'),
    ]
    for old, new in replacements:
        text = text.replace(old, new)
    return text


def fa_page():
    """/fa/ is the same app as /: the English page re-skinned with lang=fa, Persian head/headings and visible Persian catalog."""
    path = "fa/"
    title = "PLAYCHIVE | ماشین بازی، بازی تفنگی و مرد عنکبوتی آنلاین"
    desc = ("بازی آنلاین رایگان و بدون نصب روی گوشی و کامپیوتر: ماشین بازی، بازی تفنگی و شوتر، "
            "مرد عنکبوتی (اسپایدرمن)، بازی ترسناک و زامبی، فکری و استراتژی.")
    items = []
    for i, g in enumerate(PLAYABLE, 1):
        rel, _, _ = image_info(g["artwork"])
        vgame = {
            "@type": "VideoGame",
            "@id": f"{url_for(g['runtimeUrl'])}#game",
            "name": g["name"],
            "url": url_for(g["runtimeUrl"]),
            "genre": FA_GENRE.get(g["genre"], g["genre"]),
            "description": FA_DESC.get(g["id"], ""),
            "image": url_for(rel),
            "gamePlatform": "Web browser",
            "applicationCategory": "Game",
            "inLanguage": ["en", "fa"] if g["id"] in ("marde-ankabooti", "drift") else "en",
        }
        if is_free(g):
            vgame["offers"] = {"@type": "Offer", "price": "0", "priceCurrency": "USD", "availability": "https://schema.org/InStock", "url": url_for(g["runtimeUrl"])}
        items.append({"@type": "ListItem", "position": i, "url": url_for(g["runtimeUrl"]), "item": vgame})
    graph = [
        organization(),
        {"@type": "WebPage", "@id": f"{BASE}/fa/#page", "url": f"{BASE}/fa/", "name": title, "description": desc,
         "inLanguage": "fa", "dateModified": UPDATED, "isPartOf": {"@id": SITE_ID}, "publisher": {"@id": ORG_ID},
         "mainEntity": {"@type": "ItemList", "name": "بازی‌های قابل اجرا در PLAYCHIVE",
                        "numberOfItems": len(items), "itemListElement": items}},
        {"@type": "BreadcrumbList", "itemListElement": [
            {"@type": "ListItem", "position": 1, "name": "PLAYCHIVE", "item": f"{BASE}/"},
            {"@type": "ListItem", "position": 2, "name": "فارسی", "item": f"{BASE}/fa/"}]},
        faq_jsonld(FA_FAQ, "fa"),
        fa_reference_ld(),
    ]
    head = head_block(
        title=title, desc=desc, path=path, image=DEFAULT_OG,
        image_alt="PLAYCHIVE: ماشین بازی، بازی تفنگی، مرد عنکبوتی و بازی آنلاین رایگان", extra_ld=graph, locale="fa_IR",
        alternates=[("en", f"{BASE}/"), ("fa", f"{BASE}/fa/"), ("x-default", f"{BASE}/")],
        extra_head=('  <meta name="keywords" content="ماشین بازی, بازی تفنگی, بازی مرد عنکبوتی, بازی اسپایدرمن, بازی آنلاین رایگان, بازی بدون نصب, بازی گوشی, بازی کامپیوتر, بازی ترسناک, بازی زامبی, بازی فکری, بازی اکشن, Mard-e Ankabooti" />\n'
                    "  <link rel=\"preload\" as=\"font\" type=\"font/woff2\" crossorigin href=\"assets/fonts/Vazirmatn-Regular.woff2\" />\n"
                    "  <link rel=\"preload\" as=\"font\" type=\"font/woff2\" crossorigin href=\"assets/fonts/Vazirmatn-Bold.woff2\" />"),
    )
    text = (ROOT / "index.html").read_text(encoding="utf-8")
    text = apply_head(text, head)
    text = apply_body(text, fa_static(), "</main>")
    text = _pre_translate_fa_html(text)
    text = text.replace('<html lang="en">', '<html lang="fa" dir="rtl">', 1)
    # The page lives one folder down but shares every asset with the root app.
    text = text.replace("<head>", '<head>\n  <base href="../" />', 1)
    # With a <base>, bare #fragments would leave /fa/; point them back at this page.
    text = re.sub(r'href="#([^"]*)"', r'href="fa/#\1"', text)
    out = ROOT / "fa/index.html"
    out.parent.mkdir(exist_ok=True)
    out.write_text(text, encoding="utf-8")


def write_fa_descriptions():
    """src/i18n/fa-descriptions.js: Persian text for every English catalog description, keyed by the English text."""
    rows = {}
    for g in GAMES:
        fa = FA_DESC.get(g["id"]) or FA_REF.get(g["id"])
        if fa:
            rows[g["description"]] = fa
    body = ",\n".join(f"  {json.dumps(k, ensure_ascii=False)}: {json.dumps(v, ensure_ascii=False)}" for k, v in rows.items())
    (ROOT / "src/i18n/fa-descriptions.js").write_text(
        "// GENERATED by scripts/generate-seo.py from FA_DESC / FA_REF. Do not edit by hand.\n"
        f"export const DESCRIPTIONS = {{\n{body},\n}};\n", encoding="utf-8")


RIGHTS_NOTE = (
    "## Rights and external entries\n\n"
    "PLAYCHIVE distinguishes bundled libre/open-source content from local-file imports and external projects. Each "
    "catalog entry keeps upstream attribution and license information. Commercial copyrighted game data is not presented "
    "as bundled free content.\n\n"
    "Entries marked `EXTERNAL LINK` are link-only references: PLAYCHIVE does not mirror their code, WASM, game archives, "
    "maps, assets, trademarks or multiplayer services, and they are excluded from the Offline Pack. Agents must not "
    "describe them as local PLAYCHIVE runtimes or PLAYCHIVE-owned downloads.\n"
)


def write_llms():
    lines = [
        "# PLAYCHIVE",
        "",
        "> PLAYCHIVE is an independent, non-commercial browser arcade for free car racing, shooting/FPS, "
        "3D web-swinging action (including Mard-e Ankabooti / مرد عنکبوتی), horror & zombie survival, puzzle and strategy games. "
        "Games run as WebAssembly or HTML5 directly in the browser, with no install and no account.",
        "",
        "Highlights: free browser play, selective per-game Offline Pack downloads, keyboard/touch (PSP-style)/gamepad/fullscreen support, "
        "local saves on your device. Created by Mahan Tavakoli (MahanKenway). Languages: English and Persian (fa). Site: https://playchive.ir",
        "",
        "## Play now",
        "",
    ]
    for g in PLAYABLE:
        note = " Requires your own lawful game data." if needs_local_data(g) else ""
        lines.append(f"- [{g['name']}]({url_for(g['runtimeUrl'])}): {g['genre']}. {first_sentence(g['description'], 170)}{note}")
    lines += [
        "",
        "## Guides and data",
        "",
        f"- [PLAYCHIVE home]({BASE}/): Searchable catalog with a static, crawlable game list.",
        f"- [Full catalog for LLMs]({BASE}/llms-full.txt): Every record with license, controls and rights status.",
        f"- [Catalog JSON]({BASE}/data/games.json): Machine-readable records for all {len(GAMES)} entries.",
        f"- [Agent guide]({BASE}/agent/): No-login discovery page for browser agents.",
        f"- [OpenAPI description]({BASE}/openapi.json): OpenAPI 3.1 spec of the read-only JSON endpoints (also listed in /.well-known/api-catalog).",
        f"- [Persian guide]({BASE}/fa/): Persian landing page (hreflang pair of the home page).",
        f"- [Privacy]({BASE}/privacy/): What is and is not collected.",
        f"- [About and contact]({BASE}/about/): Operator, imprint, licensing and how to reach the maintainer.",
        f"- [Agent skills]({BASE}/.well-known/agent-skills/index.json): Skills for browsing the catalog, launching games and describing rights.",
        f"- [MCP server]({BASE}/mcp): Read-only MCP endpoint (Streamable HTTP, POST JSON-RPC) with tools search_games, get_game, list_genres; card at {BASE}/.well-known/mcp-server-card.",
        f"- [Authentication]({BASE}/auth.md): No authentication or registration is needed; all endpoints are public and read-only.",
        "",
        RIGHTS_NOTE.rstrip(),
        "",
        "## Optional",
        "",
        f"- [Sitemap index (XML)]({BASE}/sitemap-index.xml)",
        f"- [Main sitemap (XML)]({BASE}/sitemap.xml)",
        f"- [Blog sitemap (XML)]({BASE}/sitemap-blog.xml)",
        f"- [Plain-text sitemap]({BASE}/sitemap.txt)",
        f"- [Blog RSS 2.0 (EN)]({BASE}/blog/rss.xml) · [(FA)]({BASE}/fa/blog/rss.xml)",
        f"- [Blog Atom 1.0 (EN)]({BASE}/blog/atom.xml) · [(FA)]({BASE}/fa/blog/atom.xml)",
        f"- [Blog Media RSS / mRSS (EN)]({BASE}/blog/mrss.xml) · [(FA)]({BASE}/fa/blog/mrss.xml)",
        f"- [Blog JSON Feed 1.1 (EN)]({BASE}/blog/feed.json) · [(FA)]({BASE}/fa/blog/feed.json)",
        f"- [Source repository]({REPO_URL})",
        f"- [Agent manifest]({BASE}/agent-manifest.json)",
        "",
    ]
    (ROOT / "llms.txt").write_text("\n".join(lines), encoding="utf-8")

    full = ["# PLAYCHIVE: complete catalog", "",
            "> Every catalog record on https://playchive.ir with license, controls and rights status. "
            "Generated from data/games.json.", ""]
    groups = [("Playable in the browser", "play"), ("Doom-engine campaigns and local import", "local"),
              ("External browser projects (link only, not hosted by PLAYCHIVE)", "external")]
    for title, key in groups:
        full += [f"## {title}", ""]
        for g in [x for x in GAMES if classify(x) == key]:
            full.append(f"### {g['name']}")
            full.append("")
            full.append(" ".join(g["description"].split()))
            full.append("")
            full.append(f"- Genre: {g['genre']}")
            full.append(f"- Developer: {g['studio']}")
            full.append(f"- License: {g['license']}")
            full.append(f"- Status: {g['status']}")
            full.append(f"- Runtime: {g['runtimeType']}")
            if key == "play":
                full.append(f"- Play: {url_for(g['runtimeUrl'])}")
                full.append(f"- Controls: {', '.join(g['controls'])}")
            elif key == "external":
                full.append(f"- External link (not hosted by PLAYCHIVE): {g.get('projectUrl') or g.get('publicUrl')}")
            full.append("")
    full.append(RIGHTS_NOTE)
    (ROOT / "llms-full.txt").write_text("\n".join(full), encoding="utf-8")


# ------------------------------------------------------------------ agent files

def update_agent():
    (ROOT / "agent/catalog.json").write_text((ROOT / "data/games.json").read_text(encoding="utf-8"), encoding="utf-8")
    p = ROOT / "agent/index.html"
    t = p.read_text(encoding="utf-8")
    arts = []
    for g in GAMES:
        k = classify(g)
        href = g["runtimeUrl"] if k == "play" else (g.get("projectUrl") if k == "external" else None)
        title = esc(g["name"])
        if href:
            title = f'<a href="{esc("../" + href if k == "play" else href)}">{title}</a>'
        controls = ", ".join(g["controls"]) if k == "play" else "External page or local import"
        arts.append(
            f'<article class="agent-game" data-game-id="{esc(g["id"])}"><h2>{title}</h2>'
            f'<p>{esc(" ".join(g["description"].split()))}</p><dl><div><dt>Genre</dt><dd>{esc(g["genre"])}</dd></div>'
            f'<div><dt>Status</dt><dd>{esc(g["catalogState"])}</dd></div><div><dt>Runtime</dt><dd>{esc(g["runtimeType"])}</dd></div>'
            f"<div><dt>Controls</dt><dd>{esc(controls)}</dd></div></dl></article>")
    sec = (f'<section aria-labelledby="catalog-title"><h2 id="catalog-title">Complete game catalog ({len(GAMES)} records)</h2>'
           + "".join(arts) + "</section>")
    t2 = re.sub(r'<section aria-labelledby="catalog-title">.*?</section>', lambda m: sec, t, count=1, flags=re.S)
    p.write_text(t2, encoding="utf-8")



# ------------------------------------------------------------- simple pages

def update_simple_page(rel, name, parent_name="PLAYCHIVE"):
    """Add canonical/OG/Twitter/JSON-LD to a hand-written page, keeping its own title and description."""
    p = ROOT / rel
    t = p.read_text(encoding="utf-8")
    m = re.search(r"<title>(.*?)</title>", t, re.S)
    title = html.unescape(m.group(1).strip()).replace(" \u2014 ", ": ")
    d = re.search(r'<meta\s+name="description"\s+content="([^"]*)"', t)
    desc = html.unescape(d.group(1)) if d else title
    path = rel[: -len("index.html")] if rel.endswith("index.html") else rel
    url = url_for(path)
    graph = [
        {"@type": "WebPage", "@id": f"{url}#page", "url": url, "name": title, "description": desc, "inLanguage": "en",
         "isPartOf": {"@id": SITE_ID}, "publisher": {"@id": ORG_ID}},
        {"@type": "BreadcrumbList", "itemListElement": [
            {"@type": "ListItem", "position": 1, "name": parent_name, "item": f"{BASE}/"},
            {"@type": "ListItem", "position": 2, "name": name, "item": url}]},
    ]
    block = head_block(title=title, desc=desc, path=path, image=DEFAULT_OG,
                       image_alt="PLAYCHIVE browser arcade with classic open-source game worlds", extra_ld=graph)
    p.write_text(apply_head(t, block), encoding="utf-8")


# ------------------------------------------------------- agent skills discovery

def write_skills_index():
    """Agent Skills Discovery RFC v0.2.0: /.well-known/agent-skills/index.json (served by the Worker)."""
    import hashlib as _h
    skills = []
    for d in sorted((ROOT / "agent-skills").iterdir()):
        f = d / "SKILL.md"
        if not f.is_file():
            continue
        raw = f.read_bytes()
        text = raw.decode("utf-8")
        m = re.match(r"---\n(.*?)\n---\n", text, re.S)
        assert m, f"{f}: missing frontmatter"
        fm = dict(re.findall(r"^(\w+):\s*(.+)$", m.group(1), re.M))
        assert fm["name"] == d.name, f"{f}: frontmatter name must equal folder name"
        skills.append({
            "name": fm["name"],
            "type": "skill-md",
            "description": fm["description"],
            "url": f"{BASE}/.well-known/agent-skills/{fm['name']}/SKILL.md",
            "digest": "sha256:" + _h.sha256(raw).hexdigest(),
        })
    doc = {"$schema": "https://schemas.agentskills.io/discovery/0.2.0/schema.json", "skills": skills}
    (ROOT / "agent-skills/index.json").write_text(json.dumps(doc, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")

# ---------------------------------------------------------------------- sitemap

def build_sitemap(today):
    state_path = ROOT / "data/seo-state.json"
    state = json.loads(state_path.read_text(encoding="utf-8")) if state_path.exists() else {}
    pages = [("", "index.html", "weekly", "1.0", True, DEFAULT_OG),
             ("fa/", "fa/index.html", "monthly", "0.8", True, DEFAULT_OG)]
    for g in PLAYABLE:
        if g["runtimeUrl"] == "openresident.html":
            continue
        pages.append((g["runtimeUrl"], g["runtimeUrl"], "monthly", "0.7", False, g["artwork"]))
    pages += [("agent/", "agent/index.html", "monthly", "0.4", False, None),
              ("privacy/", "privacy/index.html", "yearly", "0.3", False, None),
              ("about/", "about/index.html", "yearly", "0.3", False, None)]
    out = ['<?xml version="1.0" encoding="UTF-8"?>',
           '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" '
           'xmlns:xhtml="http://www.w3.org/1999/xhtml" '
           'xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">']
    new_state = {}
    for path, file, freq, prio, alt, img in pages:
        h = hashlib.sha256((ROOT / file).read_bytes()).hexdigest()
        prev = state.get(path or "/")
        lastmod = prev["lastmod"] if prev and prev["hash"] == h else today
        new_state[path or "/"] = {"hash": h, "lastmod": lastmod}
        out.append("  <url>")
        out.append(f"    <loc>{esc(url_for(path))}</loc>")
        out.append(f"    <lastmod>{lastmod}</lastmod>")
        out.append(f"    <changefreq>{freq}</changefreq>")
        out.append(f"    <priority>{prio}</priority>")
        if alt:
            out.append(f'    <xhtml:link rel="alternate" hreflang="en" href="{BASE}/" />')
            out.append(f'    <xhtml:link rel="alternate" hreflang="fa" href="{BASE}/fa/" />')
            out.append(f'    <xhtml:link rel="alternate" hreflang="x-default" href="{BASE}/" />')
        if img:
            rel, _, _ = image_info(img)
            out.append(f"    <image:image><image:loc>{esc(url_for(rel))}</image:loc></image:image>")
        out.append("  </url>")
    out.append("</urlset>")
    (ROOT / "sitemap.xml").write_text("\n".join(out) + "\n", encoding="utf-8")
    state_path.write_text(json.dumps(new_state, indent=2, sort_keys=True) + "\n", encoding="utf-8")
    # Also emit a sitemap index uniting sitemap.xml and sitemap-blog.xml for clean GSC discovery.
    sm_index = [
        '<?xml version="1.0" encoding="UTF-8"?>',
        '<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
        f'  <sitemap><loc>{BASE}/sitemap.xml</loc><lastmod>{today}</lastmod></sitemap>',
    ]
    if (ROOT / "sitemap-blog.xml").exists():
        sm_index.append(f'  <sitemap><loc>{BASE}/sitemap-blog.xml</loc><lastmod>{today}</lastmod></sitemap>')
    sm_index.append("</sitemapindex>")
    (ROOT / "sitemap-index.xml").write_text("\n".join(sm_index) + "\n", encoding="utf-8")
    # Also emit a plain-text sitemap (Sitemaps.org 0.9 UTF-8, one URL per line) uniting all canonical URLs.
    import xml.etree.ElementTree as ET
    txt_urls: list[str] = []
    seen_txt: set[str] = set()
    sm_ns = {"s": "http://www.sitemaps.org/schemas/sitemap/0.9"}
    for sm_file in (ROOT / "sitemap.xml", ROOT / "sitemap-blog.xml"):
        if not sm_file.exists():
            continue
        sm_root = ET.parse(sm_file).getroot()
        for loc_el in sm_root.findall(".//s:loc", sm_ns):
            val = (loc_el.text or "").strip()
            if val and val not in seen_txt:
                seen_txt.add(val)
                txt_urls.append(val)
    (ROOT / "sitemap.txt").write_text("\n".join(txt_urls) + "\n", encoding="utf-8")


def write_markdown():
    """md/<page>.md for `Accept: text/markdown` (the Worker maps URLs to these files)."""
    import shutil, sys
    sys.path.insert(0, str(ROOT / "scripts"))
    import htmlmd
    out = ROOT / "md"
    out.mkdir(parents=True, exist_ok=True)
    # Preserve md/blog and md/fa/blog which are generated by scripts/build-blog.py
    for child in list(out.iterdir()):
        if child.name == "blog":
            continue
        if child.name == "fa" and child.is_dir():
            for fa_child in list(child.iterdir()):
                if fa_child.name == "blog":
                    continue
                if fa_child.is_dir():
                    shutil.rmtree(fa_child, ignore_errors=True)
                else:
                    fa_child.unlink(missing_ok=True)
            continue
        if child.is_dir():
            shutil.rmtree(child, ignore_errors=True)
        else:
            child.unlink(missing_ok=True)
    pages = ["index.html", "fa/index.html", "about/index.html", "privacy/index.html", "agent/index.html"]
    pages += [g["runtimeUrl"] for g in PLAYABLE if g["runtimeUrl"] != "openresident.html"]
    for rel in pages:
        src = (ROOT / rel).read_text(encoding="utf-8")
        path = rel[: -len("index.html")] if rel.endswith("index.html") else rel
        dest = out / ((path + "index.md") if path == "" or path.endswith("/") else rel[: -len(".html")] + ".md")
        dest.parent.mkdir(parents=True, exist_ok=True)
        dest.write_text(htmlmd.page_to_markdown(src, url_for(path)), encoding="utf-8")


def write_indexnow():
    (ROOT / f"{INDEXNOW_KEY}.txt").write_text(INDEXNOW_KEY, encoding="utf-8")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--date", default=datetime.date.today().isoformat())
    args = ap.parse_args()
    global UPDATED
    UPDATED = args.date
    for g in PLAYABLE:
        update_game_page(g)
    update_hub()
    fa_page()
    write_fa_descriptions()
    update_agent()
    update_simple_page("agent/index.html", "Agent guide")
    update_simple_page("privacy/index.html", "Privacy")
    update_simple_page("about/index.html", "About")
    write_skills_index()
    write_llms()
    write_indexnow()
    write_markdown()
    build_sitemap(args.date)
    print(f"playable pages: {len(PLAYABLE)}, catalog records: {len(GAMES)}")


if __name__ == "__main__":
    main()
