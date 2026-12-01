#!/usr/bin/env python3
"""Refresh data/videos.json from AM Network's public YouTube feeds.

Reads the channel's public RSS feeds only (no API key, no cookies):
  - the channel feed  -> playlist "latest"
  - each public playlist feed (known ids + any found on the channel's
    /playlists page)
Titles are kept exactly as published (HTML entities decoded).
Empty playlists are skipped. Run: python3 scripts/update-videos.py
"""
import html
import json
import os
import re
import sys
import urllib.request
import xml.etree.ElementTree as ET
from datetime import datetime, timezone

CHANNEL_ID = "UCLTpZlXOE12XseYuHzcvaJQ"
HANDLE = "amnetwork_io"
KNOWN_PLAYLISTS = ["PLDDjBL1diUsU", "PLTwjYnEoaBiY", "PLBIeW6NzbGzM"]
FEED = "https://www.youtube.com/feeds/videos.xml?"
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "data", "videos.json")
NS = {"a": "http://www.w3.org/2005/Atom", "yt": "http://www.youtube.com/xml/schemas/2015"}
UA = {"User-Agent": "Mozilla/5.0 (compatible; amn-videos/1.0)", "Accept-Language": "en"}
ID_RE = re.compile(r"^[A-Za-z0-9_-]{6,64}$")


def get(url):
    req = urllib.request.Request(url, headers=UA)
    with urllib.request.urlopen(req, timeout=30) as r:
        return r.read()


def discover_playlists():
    """Public playlist ids shown on the channel's playlists tab (best effort)."""
    try:
        page = get(f"https://www.youtube.com/@{HANDLE}/playlists").decode("utf-8", "replace")
    except Exception as e:  # network hiccup: fall back to the known list
        print(f"warn: playlists page: {e}", file=sys.stderr)
        return []
    return list(dict.fromkeys(re.findall(r'"contentId":"(PL[A-Za-z0-9_-]+)"', page)))


def clean(text):
    # ElementTree already decodes XML entities; html.unescape catches double-encoded ones.
    return html.unescape(text or "").strip()


def read_feed(query):
    root = ET.fromstring(get(FEED + query))
    title = clean(root.findtext("a:title", default="", namespaces=NS))
    videos = []
    for e in root.findall("a:entry", NS):
        vid = (e.findtext("yt:videoId", default="", namespaces=NS) or "").strip()
        if not ID_RE.match(vid):
            continue
        videos.append({
            "id": vid,
            "title": clean(e.findtext("a:title", default="", namespaces=NS)),
            "published": (e.findtext("a:published", default="", namespaces=NS) or "").strip(),
        })
    return title, videos


def main():
    playlists = []
    try:
        _, latest = read_feed(f"channel_id={CHANNEL_ID}")
        latest.sort(key=lambda v: v["published"], reverse=True)
        if latest:
            playlists.append({"id": "latest", "title": "Latest", "count": len(latest), "videos": latest})
    except Exception as e:
        print(f"warn: channel feed: {e}", file=sys.stderr)

    ids = list(dict.fromkeys(KNOWN_PLAYLISTS + discover_playlists()))
    for pid in ids:
        if not ID_RE.match(pid):
            continue
        try:
            title, videos = read_feed(f"playlist_id={pid}")
        except Exception as e:
            print(f"warn: playlist {pid}: {e}", file=sys.stderr)
            continue
        if not videos:
            continue
        playlists.append({"id": pid, "title": title, "count": len(videos), "videos": videos})

    if not playlists:
        print("error: nothing fetched, keeping the old file", file=sys.stderr)
        return 1

    data = {"updated": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"), "playlists": playlists}
    # Keep the file stable when nothing but the timestamp would change.
    try:
        with open(OUT, encoding="utf-8") as f:
            old = json.load(f)
        if old.get("playlists") == playlists:
            print("no change")
            return 0
    except (OSError, ValueError):
        pass
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    with open(OUT, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=1)
        f.write("\n")
    print("wrote", OUT, ", ".join(f"{p['title']}={p['count']}" for p in playlists))
    return 0


if __name__ == "__main__":
    sys.exit(main())
