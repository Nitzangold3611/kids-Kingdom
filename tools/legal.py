#!/usr/bin/env python3
"""Build the legal pages (privacy, terms, accessibility) from legal/<doc>.<lang>.md.

  python3 tools/legal.py            → site/<doc>.html (+ site/en/, site/ru/ when those sources exist)
  python3 tools/legal.py --pdf DIR  → also PDFs in DIR (Chrome via Playwright, Rubik font)

Tokens {{name}} {{address}} {{phone}} {{email}} become live fields on the site (filled from the admin settings);
the rest come from legal/business.json – null shows a highlighted placeholder until the client's details arrive.
"""
import json, re, sys, os, html, markdown

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DOCS = ['privacy', 'terms', 'accessibility']
LIVE = {'name', 'address', 'phone', 'email'}
L10N = {
    'he': {'dir': 'rtl', 'locale': 'he_IL', 'site': 'ממלכת הילדים', 'todo': 'להשלים', 'draft': 'טיוטה – חלק מהפרטים עדיין חסרים ויושלמו בקרוב.',
           'titles': {'privacy': 'מדיניות פרטיות', 'terms': 'תקנון האתר', 'accessibility': 'הצהרת נגישות'},
           'desc': {'privacy': 'מדיניות הפרטיות של ממלכת הילדים – איזה מידע נאסף, למה, עם מי הוא משותף והזכויות שלכם.',
                    'terms': 'תקנון האתר של ממלכת הילדים – אירועים, כרטיסייה דיגיטלית, מבצעים ומועדון לקוחות.',
                    'accessibility': 'הצהרת הנגישות של ממלכת הילדים – נגישות האתר והמקום ופרטי רכז/ת הנגישות.'},
           'labels': {'address': 'כתובת', 'phone': 'טלפון', 'email': 'מייל', 'legal_name': 'שם בעל העסק / החברה', 'legal_id': 'ע.מ. / ח.פ.',
                      'jurisdiction': 'עיר בית המשפט (למשל: בקריות ובחיפה)', 'event_policy': 'מדיניות מקדמה וביטול אירוע',
                      'card_policy': 'מדיניות החזר / ביטול כרטיסייה', 'physical': 'נגישות המקום הפיזי: חניית נכים, כניסה, שירותים נגישים, התאמות',
                      'coordinator_name': 'שם רכז/ת הנגישות', 'coordinator_phone': 'טלפון רכז/ת הנגישות', 'coordinator_email': 'מייל רכז/ת הנגישות'}},
}

def load_lang(lang):
    p = os.path.join(ROOT, 'legal', f'l10n.{lang}.json')
    if lang not in L10N and os.path.exists(p): L10N[lang] = json.load(open(p, encoding='utf-8'))
    return L10N.get(lang)

def business(lang):
    b = json.load(open(os.path.join(ROOT, 'legal', 'business.json'), encoding='utf-8'))
    p = os.path.join(ROOT, 'legal', f'business.{lang}.json')
    if lang != 'he' and os.path.exists(p): b.update({k: v for k, v in json.load(open(p, encoding='utf-8')).items() if v is not None})
    return b

def fill(md, lang, for_pdf):
    L, b = load_lang(lang), business(lang)
    def rep(m):
        k = m.group(1)
        v = b.get(k)
        if k in LIVE and not for_pdf:
            shown = html.escape(v) if v else (html.escape(b['name']) if k == 'name' else f'[{L["todo"]}: {L["labels"].get(k, k)}]')
            return f'<span data-s="{k}">{shown}</span>'
        if v: return html.escape(v) if '\n' not in v else v
        return f'<mark class="todo">[{L["todo"]}: {L["labels"].get(k, k)}]</mark>'
    return re.sub(r'\{\{(\w+)\}\}', rep, md)

def to_html(md):
    # python-markdown needs a blank line before a list and between consecutive paragraph lines
    out, prev = [], ''
    for line in md.split('\n'):
        is_item = bool(re.match(r'^\s*(- |\d+\. )', line))
        if line.strip() and prev.strip() and not prev.startswith(('|', '#')) and not line.startswith('|') and (is_item != bool(re.match(r'^\s*(- |\d+\. )', prev)) or not is_item):
            out.append('')
        out.append(line)
        prev = line
    return markdown.markdown('\n'.join(out), extensions=['tables', 'sane_lists'])

def page(doc, lang, body, has_todo):
    L = load_lang(lang)
    base = '' if lang == 'he' else f'/{lang}'
    title, desc = L['titles'][doc], L['desc'][doc]
    alt = ''.join(f'\n  <link rel="alternate" hreflang="{x}" href="https://kids-kingdom.co.il{"" if x == "he" else "/" + x}/{doc}">' for x in ('he', 'en', 'ru'))
    body = re.sub(r'<h1>.*?</h1>\s*', '', body, count=1)  # the title is in the page hero
    body = body.replace('href="/', f'href="{base}/') if base else body
    return f'''<!doctype html>
<html lang="{lang}" dir="{L["dir"]}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <title>{title} | {L["site"]}</title>
  <meta name="description" content="{desc}">
  <meta name="theme-color" content="#c02585">
  <link rel="icon" href="/favicon.png" type="image/png">
  <link rel="apple-touch-icon" href="/assets/img/apple-touch-icon.png">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Rubik:wght@400;500;700;800&family=Varela+Round&display=swap">
  <link rel="stylesheet" href="/assets/css/site.css">
  <link rel="canonical" href="https://kids-kingdom.co.il{base}/{doc}">{alt}
  <meta property="og:type" content="website">
  <meta property="og:url" content="https://kids-kingdom.co.il{base}/{doc}">
  <meta property="og:site_name" content="{L["site"]}">
  <meta property="og:title" content="{title} | {L["site"]}">
  <meta property="og:description" content="{desc}">
  <meta property="og:image" content="https://kids-kingdom.co.il/assets/img/logo.png">
  <meta property="og:locale" content="{L["locale"]}">
</head>
<body data-page="legal">
  <main id="main">
    <section class="page-hero bg-royal"><div class="wrap"><h1>{title}</h1></div></section>
    <section class="section"><div class="wrap legal rich">
{body}
{f'<p class="muted legal-draft">{L["draft"]}</p>' if has_todo else ''}
    </div></section>
  </main>
  <script type="module" src="/assets/js/simple.js"></script>
</body>
</html>
'''

PDF_CSS = '''
@font-face { font-family: Rubik; font-weight: 400; src: url(file://FONTS/rubik-hebrew-400-normal.woff2) format("woff2"); unicode-range: U+0590-05FF, U+200C-2010, U+20AA, U+25CC, U+FB1D-FB4F; }
@font-face { font-family: Rubik; font-weight: 400; src: url(file://FONTS/rubik-latin-400-normal.woff2) format("woff2"); }
@font-face { font-family: Rubik; font-weight: 400; src: url(file://FONTS/rubik-cyrillic-400-normal.woff2) format("woff2"); unicode-range: U+0301, U+0400-045F, U+0490-0491, U+04B0-04B1, U+2116; }
@font-face { font-family: Rubik; font-weight: 700; src: url(file://FONTS/rubik-hebrew-700-normal.woff2) format("woff2"); unicode-range: U+0590-05FF, U+200C-2010, U+20AA, U+25CC, U+FB1D-FB4F; }
@font-face { font-family: Rubik; font-weight: 700; src: url(file://FONTS/rubik-latin-700-normal.woff2) format("woff2"); }
@font-face { font-family: Rubik; font-weight: 700; src: url(file://FONTS/rubik-cyrillic-700-normal.woff2) format("woff2"); unicode-range: U+0301, U+0400-045F, U+0490-0491, U+04B0-04B1, U+2116; }
@page { size: A4; margin: 18mm 16mm 20mm; }
body { font-family: Rubik, sans-serif; font-size: 10.8pt; line-height: 1.6; color: #2b2440; }
.top { display: flex; align-items: center; justify-content: space-between; border-bottom: 3px solid #c02585; padding-bottom: 8px; margin-bottom: 14px; }
.top img { height: 46px; }
.top small { color: #6b6480; }
h1 { font-size: 21pt; color: #c02585; margin: 0 0 4px; }
h2 { font-size: 13pt; color: #2b2440; margin: 16px 0 4px; padding-bottom: 2px; border-bottom: 1px solid #ece3d3; break-after: avoid; }
p { margin: 0 0 6px; } ul, ol { margin: 0 0 6px; padding-inline-start: 20px; } li { margin-bottom: 2px; }
table { width: 100%; border-collapse: collapse; margin: 6px 0 10px; font-size: 9.6pt; break-inside: auto; }
th, td { border: 1px solid #ddd3e6; padding: 5px 7px; text-align: start; vertical-align: top; } th { background: #fbe8f3; }
tr { break-inside: avoid; }
mark.todo { background: #fff1a8; color: #6b4e00; padding: 0 3px; border-radius: 3px; }
a { color: #c02585; text-decoration: none; }
'''

def pdf_html(doc, lang, md_filled, extra_head=''):
    L = load_lang(lang)
    body = to_html(md_filled).replace('href="/', 'href="https://kids-kingdom.co.il/')
    return f'''<!doctype html><html lang="{lang}" dir="{L["dir"]}"><head><meta charset="utf-8"><style>{PDF_CSS.replace("FONTS", FONTS)}</style>{extra_head}</head>
<body><div class="top"><img src="file://{ROOT}/site/assets/img/logo.png" alt=""><small>kids-kingdom.co.il</small></div>{body}</body></html>'''

FONTS = os.environ.get('FONTS', '/home/claude/gen/axe/node_modules/@fontsource/rubik/files')

def render_pdf(html_str, out):
    from playwright.sync_api import sync_playwright
    tmp = out + '.html'
    open(tmp, 'w', encoding='utf-8').write(html_str)
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path='/usr/bin/google-chrome')
        pg = b.new_page()
        pg.goto('file://' + tmp)
        pg.wait_for_timeout(500)
        pg.pdf(path=out, format='A4', print_background=True, display_header_footer=True, header_template='<div></div>',
               footer_template='<div style="font-size:8px;width:100%;text-align:center;color:#999"><span class="pageNumber"></span> / <span class="totalPages"></span></div>',
               margin={'top': '18mm', 'bottom': '20mm', 'left': '16mm', 'right': '16mm'})
        b.close()
    os.remove(tmp)

def main():
    pdf_dir = sys.argv[sys.argv.index('--pdf') + 1] if '--pdf' in sys.argv else None
    for lang in ('he', 'en', 'ru'):
        if not load_lang(lang): continue
        for doc in DOCS:
            src = os.path.join(ROOT, 'legal', f'{doc}.{lang}.md')
            if not os.path.exists(src): continue
            md = open(src, encoding='utf-8').read()
            site_md = fill(md, lang, False)
            out = os.path.join(ROOT, 'site', '' if lang == 'he' else lang, f'{doc}.html')
            os.makedirs(os.path.dirname(out), exist_ok=True)
            open(out, 'w', encoding='utf-8').write(page(doc, lang, to_html(site_md), 'mark class="todo"' in site_md or '[להשלים' in site_md))
            print('wrote', os.path.relpath(out, ROOT))
            if pdf_dir and lang == 'he':
                os.makedirs(pdf_dir, exist_ok=True)
                o = os.path.join(pdf_dir, f'{L10N[lang]["titles"][doc]} – ממלכת הילדים.pdf')
                render_pdf(pdf_html(doc, lang, fill(md, lang, True)), o)
                print('pdf', o)

if __name__ == '__main__':
    main()
