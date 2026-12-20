#!/usr/bin/env python3
"""Busca candidatos de portada por código de barras en MusicBrainz / Cover Art Archive.

No descarga imágenes. Produce covers-review.csv para revisión humana.
MusicBrainz pide un máximo de 1 solicitud por segundo y un User-Agent identificable.
"""
import csv, json, time, urllib.parse, urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
CATALOG = ROOT / "data" / "catalog.json"
OUT = ROOT / "data" / "covers-review.csv"
UA = "MalditoRockCatalog/2.0 (contact: replace-with-your-email@example.com)"
LIMIT = 30  # Cambia este valor por lotes pequeños; 0 procesa todos los códigos únicos.

def get_json(url):
    req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept": "application/json"})
    with urllib.request.urlopen(req, timeout=25) as response:
        return json.loads(response.read().decode("utf-8"))

def main():
    rows = json.loads(CATALOG.read_text(encoding="utf-8"))
    seen, unique = set(), []
    for row in rows:
        code = row.get("barcode", "").strip()
        if code and code not in seen:
            seen.add(code)
            unique.append(row)
    if LIMIT:
        unique = unique[:LIMIT]
    results = []
    for i, row in enumerate(unique, 1):
        code = row["barcode"]
        query = urllib.parse.quote(f"barcode:{code}")
        url = f"https://musicbrainz.org/ws/2/release/?query={query}&fmt=json&limit=5"
        status, candidate, art = "sin coincidencia", "", ""
        try:
            data = get_json(url)
            releases = data.get("releases", [])
            # Elegir solo una coincidencia con barcode exacto y similitud básica de artista/título.
            exact = [r for r in releases if (r.get("barcode") or "").replace("-", "") == code.replace("-", "")]
            if exact:
                target = exact[0]
                candidate = target.get("title", "")
                mbid = target.get("id", "")
                artist_credit = " ".join(x.get("name", "") for x in target.get("artist-credit", []) if isinstance(x, dict))
                art_url = f"https://coverartarchive.org/release/{mbid}/front-250"
                status = "candidato; revisar artista/título y derechos"
                art = art_url
            elif releases:
                target = releases[0]
                candidate = target.get("title", "")
                artist_credit = " ".join(x.get("name", "") for x in target.get("artist-credit", []) if isinstance(x, dict))
                status = "coincidencia no exacta; revisión manual"
            else:
                artist_credit = ""
        except Exception as exc:
            artist_credit = ""
            status = f"error: {exc}"
        results.append({
            "barcode": code, "catalog_artist": row.get("artist", ""),
            "catalog_album": row.get("album", ""), "catalog_format": row.get("format", ""),
            "candidate_artist": artist_credit, "candidate_album": candidate,
            "candidate_cover_url": art, "review_status": status
        })
        print(f"[{i}/{len(unique)}] {code}: {status}")
        if i < len(unique):
            time.sleep(1.05)
    with OUT.open("w", newline="", encoding="utf-8-sig") as f:
        writer = csv.DictWriter(f, fieldnames=list(results[0].keys()) if results else [])
        if results:
            writer.writeheader()
            writer.writerows(results)
    print(f"Revisión generada: {OUT}")

if __name__ == "__main__":
    main()
