#!/usr/bin/env python3
"""Generate the English and Russian copies of the public pages: site/en/*.html, site/ru/*.html.

The Hebrew pages in site/ are the source. Each copy gets lang/dir, a translated <title>/description/Open Graph,
canonical + hreflang links, links inside the site under /en or /ru, and its fixed texts translated with
site/assets/i18n/<lang>.json (the same dictionary the pages use at runtime). Run after changing a page:

  python3 tools/i18n.py          (also adds the hreflang links to the Hebrew pages)
  python3 tools/legal.py         (the legal pages have their own sources in legal/)
"""
import json, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SITE = os.path.join(ROOT, 'site')
DOMAIN = 'https://kids-kingdom.co.il'
PAGES = ['index', 'events', 'afterschool', 'cafeteria', 'promos', 'punch-card', 'club', 'about', 'contact', '404']
LOCALE = {'en': 'en_GB', 'ru': 'ru_RU'}
HEB = re.compile(r'[֐-׿]')
LOCAL = re.compile(r'^/(?!(en|ru)(/|$)|k/|api/|img/|assets/|admin|register|favicon|\.netlify)')

def path_of(page):
    return '/' if page == 'index' else f'/{page}'

def hreflang(page):
    if page == '404': return ''
    p = path_of(page)
    tags = [f'<link rel="alternate" hreflang="he" href="{DOMAIN}{p}">']
    for l in ('en', 'ru'): tags.append(f'<link rel="alternate" hreflang="{l}" href="{DOMAIN}/{l}{"" if p == "/" else p}">')
    tags.append(f'<link rel="alternate" hreflang="x-default" href="{DOMAIN}{p}">')
    return '\n  '.join(tags)

def add_hreflang(html, page):
    html = re.sub(r'\s*<link rel="alternate" hreflang="[^"]*" href="[^"]*">', '', html)
    tags = hreflang(page)
    return html.replace('<link rel="canonical"', tags + '\n  <link rel="canonical"', 1) if tags and '<link rel="canonical"' in html else html

def build_dicts():
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
    from i18n_strings import S, P
    for i, lang in ((1, 'en'), (2, 'ru')):
        d = {'strings': {he: row[i] for row in S for he in [row[0]]}, 'patterns': [[p[0], p[i]] for p in P]}
        json.dump(d, open(os.path.join(SITE, 'assets', 'i18n', f'{lang}.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=0)

def main():
    build_dicts()
    missing = {}
    for lang in ('en', 'ru'):
        d = json.load(open(os.path.join(SITE, 'assets', 'i18n', f'{lang}.json'), encoding='utf-8'))
        strings = d.get('strings', {})
        def tr(s):
            k = s.strip()
            if not HEB.search(k): return s
            if k in strings: return s.replace(k, strings[k])
            missing.setdefault(lang, set()).add(k)
            return s
        os.makedirs(os.path.join(SITE, lang), exist_ok=True)
        for page in PAGES:
            src = open(os.path.join(SITE, f'{page}.html'), encoding='utf-8').read()
            src = add_hreflang(src, page)
            if lang == 'en':  # write the Hebrew page back with its hreflang links (once)
                open(os.path.join(SITE, f'{page}.html'), 'w', encoding='utf-8').write(src)
            h = src.replace('<html lang="he" dir="rtl">', f'<html lang="{lang}" dir="ltr">', 1)
            h = re.sub(r'(<meta property="og:locale" content=")he_IL(")', rf'\g<1>{LOCALE[lang]}\2', h)
            p = path_of(page)
            lp = f'/{lang}' + ('' if p == '/' else p)
            h = re.sub(r'(<link rel="canonical" href=")[^"]*(")', rf'\g<1>{DOMAIN}{lp}\2', h)
            h = re.sub(r'(<meta property="og:url" content=")[^"]*(")', rf'\g<1>{DOMAIN}{lp}\2', h)
            # attributes with Hebrew: content=, placeholder=, aria-label=, alt=, title=
            h = re.sub(r'((?:content|placeholder|aria-label|alt|title)=")([^"]*[֐-׿][^"]*)(")', lambda m: m.group(1) + tr(m.group(2)) + m.group(3), h)
            # text between tags (not inside <script>/<style>)
            parts = re.split(r'(<script\b.*?</script>|<style\b.*?</style>)', h, flags=re.S)
            for i in range(0, len(parts), 2):
                parts[i] = re.sub(r'>([^<>]*[֐-׿][^<>]*)<', lambda m: '>' + tr(m.group(1)) + '<', parts[i])
                parts[i] = re.sub(r'href="(/[^"]*)"', lambda m: f'href="/{lang}{"" if m.group(1) == "/" else m.group(1)}"' if LOCAL.match(m.group(1)) else m.group(0), parts[i])
            open(os.path.join(SITE, lang, f'{page}.html'), 'w', encoding='utf-8').write(''.join(parts))
    for lang, m in missing.items():
        print(f'{lang}: {len(m)} texts without translation')
        if '-v' in sys.argv:
            for k in sorted(m): print('   ', k)

if __name__ == '__main__':
    main()
