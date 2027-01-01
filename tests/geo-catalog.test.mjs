import test from "node:test";
import assert from "node:assert/strict";
import {searchGeoCatalog,geoCatalogStats} from "../app/rally/bachelorette/geo-catalog.ts";
test("offline catalog covers cities and scheduled airports worldwide",()=>{
 assert.ok(geoCatalogStats.cities>=30000);
 assert.ok(geoCatalogStats.airports>=2000);
 assert.equal(searchGeoCatalog("a").length,0);
 assert.ok(searchGeoCatalog("Austin, TX").some(p=>p.label==="Austin, Texas, United States"));
 assert.ok(searchGeoCatalog("Charleston, WV").some(p=>p.label==="Charleston, West Virginia, United States"));
 assert.ok(searchGeoCatalog("Paris, France").some(p=>p.country==="France"));
 assert.ok(searchGeoCatalog("AUS").some(p=>p.name.includes("(AUS)")&&p.tripCity==="Austin, Texas, United States"));
 assert.ok(searchGeoCatalog("LHR").some(p=>p.name.includes("(LHR)")&&p.country==="United Kingdom"));
 assert.ok(searchGeoCatalog("São Paulo").some(p=>p.country==="Brazil"));
 assert.ok(searchGeoCatalog("Sydney, Australia").every(p=>p.country==="Australia"));
 assert.ok(searchGeoCatalog("New Orleans").some(p=>p.label==="New Orleans, Louisiana, United States"));
 assert.equal(searchGeoCatalog("zzzznotacityzzzz").length,0);
});
