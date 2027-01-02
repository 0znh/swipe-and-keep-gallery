#!/usr/bin/env python3
"""Writes altstore.json from a released .ipa, so its version and permissions always match."""
import json, pathlib, plistlib, re, sys, zipfile

ipa, url, date = sys.argv[1], sys.argv[2], sys.argv[3]
with zipfile.ZipFile(ipa) as z:
    info_path = next(n for n in z.namelist() if re.fullmatch(r"Payload/[^/]+\.app/Info\.plist", n))
    info = plistlib.loads(z.read(info_path))

repo = "https://github.com/0znh/swipe-and-keep-gallery"
raw = "https://raw.githubusercontent.com/0znh/swipe-and-keep-gallery/main"
out = pathlib.Path("altstore.json")
old = json.loads(out.read_text(encoding="utf-8"))["apps"][0]["versions"] if out.exists() else []
version = {
    "version": info["CFBundleShortVersionString"],
    "buildVersion": info["CFBundleVersion"],
    "date": date,
    "downloadURL": url,
    "size": pathlib.Path(ipa).stat().st_size,
    "minOSVersion": info["MinimumOSVersion"],
}
same = lambda v: (v["version"], v["buildVersion"]) == (version["version"], version["buildVersion"])
source = {
    "name": "SwipePhoto",
    "subtitle": "Triez votre galerie en swipant",
    "iconURL": f"{raw}/public/favicon.png",
    "website": repo,
    "apps": [{
        "name": "SwipePhoto",
        "bundleIdentifier": info["CFBundleIdentifier"],
        "developerName": "0znh",
        "subtitle": "Swipez pour garder ou supprimer",
        "localizedDescription": "Triez vos photos et vidéos d'un geste et convertissez des MP4 en MP3. Développée essentiellement avec Claude et Lovable.",
        "iconURL": f"{raw}/public/favicon.png",
        "category": "photo-video",
        "versions": [version] + [v for v in old if not same(v)],
        "appPermissions": {
            "entitlements": [],
            "privacy": {k: v for k, v in info.items() if k.endswith("UsageDescription")},
        },
    }],
}
out.write_text(json.dumps(source, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
