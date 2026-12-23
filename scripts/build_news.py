"""Collect recent Ongole headlines from publishers' own RSS feeds.

    python scripts/build_news.py OUT.json [--previous URL]

Keeps the headline, its link, the source and the date, nothing else. Stories
already published (--previous) stay until they are KEEP days old, because feeds
only list the last day or so. A feed that fails is skipped; the run never
fails because of one.
"""
import argparse
import concurrent.futures as cf
import datetime as dt
import email.utils
import html
import json
import re
import sys
import unicodedata
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET
from pathlib import Path

FEEDS = [
    ("The Hindu", "https://www.thehindu.com/news/national/andhra-pradesh/feeder/default.rss"),
    ("The Hindu", "https://www.thehindu.com/news/cities/Vijayawada/feeder/default.rss"),
    ("The Hans India", "https://www.thehansindia.com/rss/andhra-pradesh"),
    ("Telangana Today", "https://telanganatoday.com/category/andhra-pradesh/feed"),
    ("The New Indian Express", "https://www.newindianexpress.com/states/andhra-pradesh/rssfeed/?id=170&getXmlFeed=true"),
    ("News18 Telugu", "https://telugu.news18.com/commonfeeds/v1/tel/rss/andhra-pradesh/prakasam.xml"),
    ("TV9 Telugu", "https://tv9telugu.com/andhra-pradesh/feed"),
]
HOSTS = {"The Hindu": "thehindu.com", "The Hans India": "thehansindia.com", "Telangana Today": "telanganatoday.com",
         "The New Indian Express": "newindianexpress.com", "News18 Telugu": "telugu.news18.com", "TV9 Telugu": "tv9telugu.com"}
KEEP, MOST, BYTES = 75, 40, 4_000_000
LOCAL = re.compile(r"\b(ongole|prakasam|rgukt|santhanuthalapadu|kothapatnam|tangutur|maddipadu|chimakurthy)\b|ఒంగోలు|ఒంగోల్|ప్రకాశం", re.I)
CORE = re.compile(r"\b(ongole|rgukt)\b|ఒంగోలు|ఒంగోల్", re.I)
# Not for a town map: crime, deaths, victims, minors and self-harm.
LEAVE = re.compile(r"rape|sexual|molest|pocso|suicide|ends? (his|her|their) life|murder|stabb|hacked|minor (girl|boy)|infant|body found|kidnap|dowry|obscene|\bdie[sd]?\b|dead|death|kill|charred|arrest|assault|"
                   "హత్య|హతమ|మృతి|మృత|ప్రాణ|అత్యాచార|చంపి|చంపే|చంపా|సమాధి|దారుణ|చనిపో|డెత్|కడతేర్|రేప్|బాలిక|బాలుడ|శవ|వివాహేతర|ఉరి|దొంగ|అరెస్ట|ఘోర|నరికి|లైంగిక|"
                   "ప్రేమ|భార్య|భర్త|అల్లుడ|కూతుర|మహిళ|యువతి|యువకు|గొంతు|కాటేసి|విషాద|మరణ|కిడ్నాప్|కత్తి|దాడి", re.I)
KINDS = [
    ("Roads", re.compile(r"accident|traffic|highway|flyover|collision|collides?|overturn|\bNH[- ]?\d|railway|trains?\b|\bbus(es)?\b|road (work|clos|block)|diver(t|sion)|రోడ్డు|రోడ్ల|హైవే|ట్రాఫిక్|బస్సు|రైలు|రైళ్ల|ప్రమాద", re.I)),
    ("Weather", re.compile(r"\brains?\b|cyclone|flood|heat ?wave|depression|storm|\bIMD\b|weather|వర్ష|వాన|తుఫాన|తుపాన|వాతావరణ|అల్పపీడన|ఎండ|చలి", re.I)),
    ("Event", re.compile(r"festival|jatara|\bfair\b|\bmela\b|concert|tournament|championship|exhibition|\bexpo\b|celebrat|procession|cultural|theatre|bull (race|show)|bullock|kite|utsav|marathon|job (fair|mela)|to (visit|inaugurate)|inaugurat|convocation|fest\b|ఉత్సవ|జాతర|తిరునాళ్ల|పండుగ|సంక్రాంతి|మేళా|పోటీ|ప్రదర్శన|కళ్యాణ|బ్రహ్మోత్స|వేడుక|ప్రారంభ|సంబర", re.I)),
]


def get(url, limit=BYTES):
    req = urllib.request.Request(url, headers={"User-Agent": "map-build/1.0", "Accept": "*/*"})
    with urllib.request.urlopen(req, timeout=25) as r:
        data = r.read(limit + 1)
    if len(data) > limit:
        raise ValueError("too large")
    return data


def text(s):
    s = html.unescape(re.sub(r"<[^>]*>", " ", html.unescape(s or "")))
    return re.sub(r"\s+", " ", "".join(c for c in s if unicodedata.category(c)[0] != "C" or c in "\n\t ")).strip()


def link(url, source):
    """Only https links to the publisher's own site, without tracking."""
    u = urllib.parse.urlsplit((url or "").strip())
    host = (u.hostname or "").lower()
    ok = u.scheme == "https" and u.port is None and not u.username and (host == HOSTS[source] or host.endswith("." + HOSTS[source]))
    return urllib.parse.urlunsplit(("https", host, u.path, "", "")) if ok else None


def feed(entry):
    source, url = entry
    try:
        raw = get(url)
        if b"<!ENTITY" in raw[:4000].upper():
            raise ValueError("entities in feed")
        items = ET.fromstring(raw.lstrip()).iter("item")
    except Exception as e:  # noqa: BLE001 - one bad feed must not stop the build
        print(f"skip {url}: {e}", file=sys.stderr)
        return []
    out = []
    for it in list(items)[:120]:
        body = text(" ".join(c.text or "" for c in it if c.tag.split("}")[-1] in ("description", "encoded")))
        try:
            when = email.utils.parsedate_to_datetime(it.findtext("pubDate").strip()).astimezone(dt.timezone.utc)
        except Exception:  # noqa: BLE001
            continue
        out.append({"title": text(it.findtext("title"))[:180], "url": link(it.findtext("link"), source), "source": source, "at": when.strftime("%Y-%m-%dT%H:%MZ"), "body": body})
    return out


def wanted(s):
    title = s["title"]
    if not title or not s["url"] or LEAVE.search(title + " " + s["body"][:400]):
        return False
    # In the headline, or datelined / repeatedly about the town.
    return bool(LOCAL.search(title) or CORE.search(s["body"][:160]) or len(LOCAL.findall(s["body"])) >= 3 or s["source"] == "News18 Telugu")


def previous(url):
    """What is live now; every field is checked again as if it were new."""
    try:
        old = json.loads(get(url))["items"]
    except Exception as e:  # noqa: BLE001
        print(f"no earlier list: {e}", file=sys.stderr)
        return []
    out = []
    for s in old if isinstance(old, list) else []:
        try:
            if s["source"] in HOSTS and re.fullmatch(r"\d{4}-\d\d-\d\dT\d\d:\d\dZ", s["at"]) and not LEAVE.search(s["title"]):
                out.append({"title": text(s["title"])[:180], "url": link(s["url"], s["source"]), "source": s["source"], "at": s["at"]})
        except (KeyError, TypeError):
            continue
    return [s for s in out if s["url"] and s["title"]]


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("out", type=Path)
    ap.add_argument("--previous")
    a = ap.parse_args()
    now = dt.datetime.now(dt.timezone.utc)
    with cf.ThreadPoolExecutor(4) as pool:
        fresh = [s for f in pool.map(feed, FEEDS) for s in f if wanted(s)]
    seen, items = set(), []
    for s in fresh + (previous(a.previous) if a.previous else []):
        age = (now - dt.datetime.strptime(s["at"], "%Y-%m-%dT%H:%MZ").replace(tzinfo=dt.timezone.utc)).days
        same = re.sub(r"\W+", "", s["title"].lower())[:60]
        if not -1 <= age <= KEEP or s["url"] in seen or same in seen:
            continue
        seen |= {s["url"], same}
        s.pop("body", None)
        s["kind"] = next((k for k, r in KINDS if r.search(s["title"])), "News")
        items.append(s)
    items.sort(key=lambda s: s["at"], reverse=True)
    a.out.write_text(json.dumps({"at": now.strftime("%Y-%m-%dT%H:%MZ"), "items": items[:MOST]}, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(f"{a.out}: {len(items[:MOST])} headlines")


if __name__ == "__main__":
    main()
