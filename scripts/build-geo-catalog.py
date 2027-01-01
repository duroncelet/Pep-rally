"""Build a compact, offline geolocation catalog from official open data dumps.
Download only these files: GeoNames cities15000.zip, admin1CodesASCII.txt,
countryInfo.txt from https://download.geonames.org/export/dump/ and
OurAirports airports.csv, regions.csv from https://ourairports.com/data/.
Use: python scripts/build-geo-catalog.py INPUT_DIR
GeoNames CC BY 4.0/attribution required, OurAirports public domain.
"""
import csv,json,sys,zipfile
from pathlib import Path
from datetime import datetime, timezone
root=Path(sys.argv[1])
countries={r[0]:r[4] for line in (root/'countryInfo.txt').read_text(encoding='utf-8').splitlines() if line and not line.startswith('#') and len(r:=line.split('\t'))>=5}
regions={r[0]:r[1] for line in (root/'admin1CodesASCII.txt').read_text(encoding='utf-8').splitlines() if len(r:=line.split('\t'))>=2}
cities=[]
with zipfile.ZipFile(root/'cities15000.zip') as z:
    for line in z.read('cities15000.txt').decode().splitlines():
        r=line.split('\t')
        if len(r)<19 or r[6]!='P' or r[8] not in countries: continue
        cc=r[8]; state=r[10]; region=regions.get(cc+'.'+state,'')
        # Indexed by canonical and ASCII names, not every alternate transliteration.
        cities.append([int(r[0]),r[1],r[2],region,countries[cc],round(float(r[4]),4),round(float(r[5]),4),int(r[14] or 0),cc,state])
cities.sort(key=lambda r:(-r[7],r[0]))
with (root/'regions.csv').open(encoding='utf-8',newline='') as f: airport_regions={r['code']:r['name'] for r in csv.DictReader(f)}
airports=[]
with (root/'airports.csv').open(encoding='utf-8',newline='') as f:
    for r in csv.DictReader(f):
        cc=r['iso_country']; code=r['iata_code']; region_code=r['iso_region'];
        if r['type'] not in ('large_airport','medium_airport') or not r['scheduled_service']=='yes' or not code or len(code)!=3 or cc not in countries: continue
        if not r['name'] or not r['municipality']: continue
        airports.append([int(r['id']),r['name'],code,r['municipality'],airport_regions.get(region_code,''),countries[cc],round(float(r['latitude_deg']),4),round(float(r['longitude_deg']),4),cc,region_code.split('-',1)[-1],r['type']=='large_airport'])
airports.sort(key=lambda r:(not r[10],r[2],r[0]))
out={'generated':datetime.now(timezone.utc).date().isoformat(),'sources':['https://www.geonames.org/export/','https://ourairports.com/data/'],'cities':cities,'airports':airports}
target=Path(__file__).resolve().parents[1]/'app/rally/bachelorette/geo-catalog.json'
target.write_text(json.dumps(out,ensure_ascii=False,separators=(',',':'))+'\n',encoding='utf-8')
print(f'Wrote {len(cities):,} cities, {len(airports):,} airports; {target.stat().st_size:,} bytes')
