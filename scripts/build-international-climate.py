#!/usr/bin/env python3
"""Build a small offline, regional climate reference from NASA POWER daily data.

One point per distinct destination; no runtime requests or user data.
Daily T2M_MAX/T2M_MIN observations are averaged by calendar month. We do
not use climatology extreme fields, which can mislead trip planners.
Sources: https://power.larc.nasa.gov/docs/services/api/temporal/daily/
          https://power.larc.nasa.gov/docs/referencing/
"""
import datetime
import json
import pathlib
import statistics
import time
import urllib.parse
import urllib.request

CITIES = [
    ("Mexico City", "Mexico", 19.4326, -99.1332),
    ("Cancún", "Mexico", 21.1619, -86.8515),
    ("Tulum", "Mexico", 20.2114, -87.4654),
    ("Cabo San Lucas", "Mexico", 22.8905, -109.9167),
    ("Puerto Vallarta", "Mexico", 20.6534, -105.2253),
    ("London", "United Kingdom", 51.5072, -0.1276),
    ("Paris", "France", 48.8566, 2.3522),
    ("Lisbon", "Portugal", 38.7223, -9.1393),
    ("Barcelona", "Spain", 41.3874, 2.1686),
    ("Toronto", "Canada", 43.6532, -79.3832),
    ("Montreal", "Canada", 45.5017, -73.5673),
    ("Vancouver", "Canada", 49.2827, -123.1207),
]
START, END = "19910101", "20201231"
EXPECTED = {
    (datetime.date(1991, 1, 1) + datetime.timedelta(days=n)).strftime("%Y%m%d")
    for n in range((datetime.date(2020, 12, 31) - datetime.date(1991, 1, 1)).days + 1)
}

def fetch_city(city, country, lat, lon):
    query = urllib.parse.urlencode({
        "parameters": "T2M_MAX,T2M_MIN", "community": "SB",
        "longitude": lon, "latitude": lat, "format": "JSON",
        "start": START, "end": END,
    })
    url = "https://power.larc.nasa.gov/api/temporal/daily/point?" + query
    request = urllib.request.Request(url, headers={"User-Agent": "PepRallyClimateReference/1.0"})
    with urllib.request.urlopen(request, timeout=30) as response:
        body = json.load(response)
    params = body["properties"]["parameter"]
    if any(body["parameters"][p]["units"] != "C" for p in ("T2M_MAX", "T2M_MIN")):
        raise ValueError("Unexpected source units")
    highs, lows = params["T2M_MAX"], params["T2M_MIN"]
    if set(highs) != EXPECTED or set(lows) != EXPECTED:
        raise ValueError("Incomplete date range")
    if any(not -90 <= lows[d] <= highs[d] <= 70 for d in EXPECTED):
        raise ValueError("Missing or invalid climate values")
    monthly = []
    for month in range(1, 13):
        days = [d for d in EXPECTED if int(d[4:6]) == month]
        monthly.append([round(statistics.mean(field[d] for d in days) * 1.8 + 32, 1) for field in (highs, lows)])
    return {"city": city, "country": country, "latitude": lat, "longitude": lon,
            "source": url, "period": "1991–2020", "values": monthly}

def main():
    entries = []
    for city in CITIES:
        entries.append(fetch_city(*city))
        print(city[0], "OK", flush=True)
        time.sleep(1.5)
    out = pathlib.Path(__file__).resolve().parents[1] / "app/rally/bachelorette/international-climate.json"
    out.write_text(json.dumps(entries, ensure_ascii=False, separators=(",", ":")) + "\n")

if __name__ == "__main__":
    main()
