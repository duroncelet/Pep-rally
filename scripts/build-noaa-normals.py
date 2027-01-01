#!/usr/bin/env python3
"""Convert NOAA's official 1991–2020 station archive into a compact U.S. airport/station subset.
Source: https://www.ncei.noaa.gov/data/normals-monthly/1991-2020/archive/us-climate-normals_1991-2020_v1.0.1_monthly_multivariate_by-station_c20230404.tar.gz
Usage: python scripts/build-noaa-normals.py downloaded.tar.gz
No user data or network calls are involved. USW stations only; require complete, non-provisional values.
"""
import csv, io, json, math, sys, tarfile
from pathlib import Path
stations=[]
with tarfile.open(sys.argv[1]) as archive:
    for f in archive:
        if not f.name.startswith("USW") or not f.name.endswith(".csv"):
            continue
        rows=list(csv.DictReader(io.TextIOWrapper(archive.extractfile(f))))
        by_month={r["DATE"]:r for r in rows}
        try:
            months=[by_month[f"{m:02d}"] for m in range(1,13)]
            pairs=[(float(r["MLY-TMAX-NORMAL"]),float(r["MLY-TMIN-NORMAL"])) for r in months]
            if any(not (-100<=lo<=hi<=150) for hi,lo in pairs): continue
            if any(r.get("comp_flag_MLY-TMAX-NORMAL","").strip() not in ("S","R") or r.get("comp_flag_MLY-TMIN-NORMAL","").strip() not in ("S","R") for r in months):continue
            r=months[0]
            stations.append([r["STATION"],r["NAME"],round(float(r["LATITUDE"]),4),round(float(r["LONGITUDE"]),4),[math.floor(n+0.5) for pair in pairs for n in pair]])
        except (ValueError, KeyError):
            continue
stations.sort(key=lambda s:s[0])
out=Path(__file__).resolve().parents[1]/"app/rally/bachelorette/noaa-normals.json"
out.write_text(json.dumps(stations,separators=(",",":"))+"\n")
print(len(stations),"complete standard/representative station normals",out.stat().st_size,"bytes")
