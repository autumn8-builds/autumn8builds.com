"""Build the glossary page and the site's help-button data from glossary/terms.json.

Run from the repo root:  python3 tools/build_glossary.py

terms.json is the one place to edit a term. This script writes:
  glossary/index.html     the glossary page
  glossary/help-terms.js  short definitions used by the (?) help buttons
"""
import json, re, html, pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
DATA = json.loads((ROOT / "glossary" / "terms.json").read_text())
out_path = ROOT / "glossary" / "index.html"
m = re.search(r'<span aria-hidden="true"><svg.*?</svg></span>', (ROOT / "index.html").read_text(), re.S)
brand_svg = m.group(0)
esc = html.escape
GROUPS = [(g["id"], g["title"], g["terms"]) for g in DATA["groups"]]

def strip_tags(s):
    return html.unescape(re.sub(r"<[^>]+>", "", s))

count = sum(len(g[2]) for g in GROUPS)

jump = "\n".join(
    f'      <a href="#{gid}">{esc(title)}</a>' for gid, title, _ in GROUPS)

sections = []
for gid, title, terms in GROUPS:
    items = []
    for t in terms:
        ex_html = f'\n        <p class="ex">{t["example"]}</p>' if t.get("example") else ""
        links = "; ".join(f'<a href="{esc(s["url"])}">{esc(s["name"])}</a>' for s in t["sources"])
        if t.get("official_definition", True):
            src_html = f"Checked against: {links}" if links else ""
        else:
            src_html = "A common contracting term with no official definition." + (f" See also: {links}" if links else "")
        src_p = f'\n        <p class="src">{src_html}</p>' if src_html else ""
        items.append(f'''      <div class="term" id="{t["id"]}">
        <dt><a class="anchor" href="#{t["id"]}">{esc(t["term"])}</a></dt>
        <dd>
        <p>{esc(t["long"])}</p>{ex_html}{src_p}
        </dd>
      </div>''')
    sections.append(f'''  <section id="{gid}" aria-labelledby="{gid}-h">
    <h2 id="{gid}-h">{esc(title)}</h2>
    <dl>
{chr(10).join(items)}
    </dl>
  </section>''')

ld = {
  "@context": "https://schema.org",
  "@type": "DefinedTermSet",
  "name": "Government contracting glossary",
  "url": "https://autumn8builds.com/glossary/",
  "publisher": {"@type": "Organization", "name": "Autumn8 Builds", "url": "https://autumn8builds.com/"},
  "hasDefinedTerm": [],
}
for _, _, terms in GROUPS:
    for t in terms:
        e = {"@type": "DefinedTerm", "name": t["term"], "description": t["long"],
             "url": f"https://autumn8builds.com/glossary/#{t['id']}"}
        if t.get("alt_name"):
            e["alternateName"] = t["alt_name"]
        ld["hasDefinedTerm"].append(e)
ld_json = json.dumps(ld, ensure_ascii=False, indent=1).replace("</", "<\\/")

page = f'''<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Government Contracting Glossary: Plain-English Terms for Small Contractors | Autumn8 Builds</title>
<meta name="description" content="Plain-English definitions of {count} government contracting terms small cleaning and landscaping businesses run into, from SAM.gov, UEI and NAICS codes to set-asides, wage determinations, option years and recompetes. Each one checked against an official source.">
<link rel="canonical" href="https://autumn8builds.com/glossary/">
<link rel="icon" href="../logo.svg" type="image/svg+xml">
<script type="application/ld+json">
{ld_json}
</script>
<style>
@font-face{{font-family:Inter;font-weight:100 900;font-display:swap;src:url(../fonts/inter.woff2) format("woff2")}}
@font-face{{font-family:"Inter Tight";font-weight:800;font-display:swap;src:url(../fonts/inter-tight.woff2) format("woff2")}}
:root{{color-scheme:light;--blue:#003B6F;--deep:#00264A;--cyan:#00FFFF;--white:#FBFCFD;--ink:#0B1F33;--soft:#4A5D70;--line:#D5DEE7;--panel:#EEF3F8}}
*{{box-sizing:border-box;min-width:0}}
body{{margin:0;background:var(--white);color:var(--ink);font:16.5px/1.6 Inter,system-ui,sans-serif;overflow-x:clip}}
html{{scroll-padding-top:76px;scroll-behavior:smooth}}
@media(prefers-reduced-motion:reduce){{html{{scroll-behavior:auto}}}}
a{{color:var(--blue);font-weight:600}}
a:focus-visible{{outline:3px solid var(--cyan);outline-offset:3px}}
h1,h2{{font-family:"Inter Tight",Inter,sans-serif;font-weight:800;line-height:1.08;margin:0 0 .5em}}
h1{{font-size:clamp(32px,5vw,50px)}}
h2{{font-size:clamp(24px,3vw,32px);padding-top:8px}}
.wrap{{max-width:900px;margin:0 auto;padding:0 20px}}
header{{position:sticky;top:0;z-index:5;background:var(--deep);color:var(--white)}}
header .wrap{{max-width:1180px;display:flex;align-items:center;justify-content:space-between;gap:16px;min-height:60px;flex-wrap:wrap}}
.brand{{display:flex;align-items:center;gap:10px;color:var(--white);text-decoration:none;font-family:"Inter Tight";font-size:19px}}
.brand svg{{width:30px;height:34px}}
nav{{display:flex;gap:4px;flex-wrap:wrap}}
nav a{{color:var(--white);text-decoration:none;font-weight:600;padding:10px 12px;border-radius:6px}}
nav a:hover,nav a[aria-current]{{background:rgba(0,255,255,.12);color:var(--cyan)}}
.hero{{background:var(--blue);color:var(--white);padding:44px 0 40px}}
.hero p{{font-size:18px;max-width:40em;color:#DCE8F3;margin:0 0 14px}}
.jump{{display:flex;flex-wrap:wrap;gap:8px;margin-top:22px;padding-top:18px;border-top:1px solid rgba(0,255,255,.35)}}
.jump a{{color:var(--white);text-decoration:none;border:1.5px solid var(--cyan);border-radius:999px;padding:6px 14px;font-size:15px;min-height:36px;display:inline-flex;align-items:center}}
.jump a:hover{{background:rgba(0,255,255,.14);color:var(--cyan)}}
main section{{padding:40px 0 8px}}
dl{{margin:0}}
.term{{border-top:1px solid var(--line);padding:18px 0 14px}}
dt{{font-family:"Inter Tight",Inter,sans-serif;font-weight:800;font-size:20px;line-height:1.25;margin:0 0 6px}}
dt a.anchor{{color:var(--ink);text-decoration:none}}
dt a.anchor:hover{{color:var(--blue);text-decoration:underline}}
dd{{margin:0}}
dd p{{margin:0 0 8px;max-width:44em}}
.ex{{background:var(--panel);border-left:4px solid var(--blue);padding:8px 12px;border-radius:0 8px 8px 0;color:var(--ink);font-size:15.5px}}
.src{{font-size:14px;color:var(--soft)}}
.src a{{font-weight:500}}
.note{{background:var(--panel);border-radius:12px;padding:20px 22px;margin:44px 0 0}}
.note h2{{font-size:22px}}
.note p{{margin:0 0 10px;color:var(--soft)}}
footer{{background:var(--deep);color:#B8C9DA;font-size:14.5px;padding:28px 0;margin-top:56px}}
footer .wrap{{max-width:1180px;display:flex;justify-content:space-between;gap:16px;flex-wrap:wrap}}
footer a{{color:var(--cyan)}}
@media(max-width:560px){{header .wrap{{min-height:52px;gap:2px 16px;padding-top:6px;padding-bottom:6px}}nav a{{padding:8px 9px}}.hero{{padding:28px 0 30px}}.hero p{{font-size:17px}}}}
</style>
</head>
<body>
<header>
  <div class="wrap">
    <a class="brand" href="../" aria-label="Autumn8 Builds home">{brand_svg}Autumn8 Builds</a>
    <nav aria-label="Main">
      <a href="../#tools">Tools</a>
      <a href="../#free">Free tools</a>
      <a href="../#digest">Digest</a>
      <a href="../#guides">Guides</a>
      <a href="./" aria-current="page">Glossary</a>
      <a href="../#about">About</a>
      <a href="../#contact">Contact</a>
    </nav>
  </div>
</header>

<main>
<div class="hero">
  <div class="wrap">
    <h1>Government contracting glossary</h1>
    <p>{count} terms you'll run into when you bid on government cleaning, landscaping and other service work, in plain English.</p>
    <p>Each definition was checked against an official source, named under the entry. These are short summaries, not legal advice, and the rules change, so check the source before you rely on one.</p>
    <nav class="jump" aria-label="Glossary sections">
{jump}
    </nav>
  </div>
</div>

<div class="wrap">
{chr(10).join(sections)}

  <div class="note">
    <h2>Federal terms, mostly</h2>
    <p>These are the words federal agencies use. State, county and city bids use many of the same words, but each one has its own rules, portals and thresholds, so read the bid's own instructions.</p>
    <p>Missing a term, or found one that's out of date? Email <a href="mailto:hello@autumn8builds.com">hello@autumn8builds.com</a>.</p>
  </div>
</div>
</main>

<footer>
  <div class="wrap">
    <span>© 2027 Autumn8Builds LLC, an independent software company, not a government agency. <a href="../">More from Autumn8 Builds</a> · <a href="../privacy/">Privacy</a></span>
    <span>Definitions last checked {DATA["checked"]}. This page uses no cookies, no tracking and no forms.</span>
  </div>
</footer>
</body>
</html>
'''
out_path.write_text(page)
tips = {t["id"]: {"term": t["term"], "short": t["short"]} for _, _, terms in GROUPS for t in terms}
(ROOT / "glossary" / "help-terms.js").write_text(
    "// Generated by tools/build_glossary.py from glossary/terms.json. Edit terms.json, not this file.\n"
    "window.A8B_TERMS = " + json.dumps(tips, ensure_ascii=False, indent=1) + ";\n")
print("wrote glossary/index.html and glossary/help-terms.js,", count, "terms")
