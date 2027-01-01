import {searchGeoCatalog,geoCatalogStats} from "../../rally/bachelorette/geo-catalog.ts";
export const dynamic = "force-dynamic";
// Static, attributed open-data catalog. No API keys, provider bill, or personal data transfer.
export async function GET(request:Request) {
  const query=new URL(request.url).searchParams.get("q")?.trim()||"";
  if(query.length<2||query.length>160)return Response.json({error:"Type at least 2 characters to search for a city or airport."},{status:400});
  return Response.json({places:searchGeoCatalog(query,8),source:"GeoNames and OurAirports",asOf:geoCatalogStats.asOf},{headers:{"Cache-Control":"public, max-age=86400"}});
}
