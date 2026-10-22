import os
import re
import json
import time
import html as html_lib
import urllib.request

SITEMAP_URL = "https://www.electai.co.za/sitemap.xml"
HEADERS = {"User-Agent": "Mozilla/5.0 (CivicRewardsSA data check; contact Hello@signaldesk.co.za)"}
OUTPUT_PATH = os.path.join(os.path.dirname(__file__), ".data", "election-2026-candidates.json")

def fetch(url):
    req = urllib.request.Request(url, headers=HEADERS)
    with urllib.request.urlopen(req, timeout=20) as resp:
        return resp.read().decode("utf-8")

def get_municipality_urls():
    xml = fetch(SITEMAP_URL)
    urls = re.findall(r"<loc>([^<]+)</loc>", xml)
    # Sitemap also lists per-candidate "manifesto" pages under .../independent/
    # (e.g. independent/79800048-mphogeorgeeaye) — not municipality pages,
    # 0 wards each, exclude them.
    return [
        u
        for u in urls
        if "/councillors-in-my-ward/" in u and "/independent/" not in u
    ]

WARD_BLOCK_RE = re.compile(
    r'<section id="ward-(\d+)" class="summary-topic ward-block"><h2>Ward \d+ · ([^<]*)</h2>.*?<ul class="candidate-list[^"]*">(.*?)</ul>',
    re.S,
)
CANDIDATE_RE = re.compile(
    r'<li><span class="candidate-line"><strong>([^<]+)</strong>,\s*(\d+)\s*years old</span>'
    r'<span class="party-name">(.*?)</span></li>',
    re.S,
)
TAG_RE = re.compile(r"<[^>]+>")

def strip_tags(s):
    return html_lib.unescape(TAG_RE.sub("", s)).strip()

PARTY_MARK_RE = re.compile(r'<span class="party-mark[^"]*"[^>]*>.*?</span>', re.S)

def extract_party_name(party_html):
    rest = PARTY_MARK_RE.sub("", party_html, count=1)
    return strip_tags(rest)

def parse_municipality_page(html, url):
    slug_code = url.rstrip("/").rsplit("/", 1)[-1]
    h1 = re.search(r"<h1>(.*?)</h1>", html, re.S)
    muni_name = strip_tags(h1.group(1)).split(":")[0].strip() if h1 else slug_code
    note = re.search(r'<p class="note">(.*?)</p>', html, re.S)
    province = None
    if note:
        note_text = strip_tags(note.group(1))
        parts = [p.strip() for p in note_text.split("·")]
        if len(parts) >= 2:
            province = parts[1].split(" Voters")[0].strip()

    wards = []
    for m in WARD_BLOCK_RE.finditer(html):
        ward_number, areas, candidates_html = m.groups()
        candidates = []
        for cm in CANDIDATE_RE.finditer(candidates_html):
            name, age, party_html = cm.groups()
            party = extract_party_name(party_html) or "Independent"
            candidates.append({"name": html_lib.unescape(name.strip()), "age": int(age), "party": party})
        wards.append({
            "ward_number": ward_number,
            "areas": html_lib.unescape(areas.strip()),
            "candidates": candidates,
        })

    return {
        "municipality_slug": slug_code,
        "municipality_name": muni_name,
        "province": province,
        "source_url": url,
        "ward_count": len(wards),
        "wards": wards,
    }

def main():
    urls = get_municipality_urls()
    print(f"Found {len(urls)} municipality pages")
    results = []
    errors = []
    for i, url in enumerate(urls, 1):
        try:
            html = fetch(url)
            data = parse_municipality_page(html, url)
            results.append(data)
            if i % 20 == 0 or i == len(urls):
                print(f"[{i}/{len(urls)}] {data['municipality_name']} - {data['ward_count']} wards")
        except Exception as e:
            errors.append({"url": url, "error": str(e)})
            print(f"ERROR {url}: {e}")
        time.sleep(0.25)

    total_wards = sum(r["ward_count"] for r in results)
    total_candidates = sum(len(w["candidates"]) for r in results for w in r["wards"])

    os.makedirs(os.path.dirname(OUTPUT_PATH), exist_ok=True)
    with open(OUTPUT_PATH, "w") as f:
        json.dump({"municipalities": results, "errors": errors}, f, indent=2)

    print("\n--- SUMMARY ---")
    print(f"Municipalities scraped: {len(results)}")
    print(f"Total wards: {total_wards}")
    print(f"Total candidate rows: {total_candidates}")
    print(f"Errors: {len(errors)}")
    print(f"Saved to {OUTPUT_PATH}")

if __name__ == "__main__":
    main()
