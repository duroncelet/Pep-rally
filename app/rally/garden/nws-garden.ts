// Transform NWS gridded forecast data into estimated local calendar-day summaries.
// These are forecast values, NOT station observations. Never fill gaps with zero.
type Interval={start:number;end:number;value:number};
type GridField={uom?:string;values?:Array<{validTime?:string;value?:unknown}>};
type Grid=Record<string,GridField|undefined>;
const HOUR=3600000;
function duration(value:string){
 const m=/^P(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+(?:\.\d+)?)S)?)?$/.exec(value);
 if(!m)return 0;
 return ((Number(m[1]||0)*24+Number(m[2]||0))*3600+Number(m[3]||0)*60+Number(m[4]||0))*1000;
}
function intervals(grid:Grid,key:string,uom:string,low:number,high:number):Interval[]{
 const data=grid[key];if(data?.uom!==uom||!Array.isArray(data.values))return [];
 return data.values.flatMap(row=>{
   if(typeof row.validTime!=="string"||typeof row.value!=="number"||!Number.isFinite(row.value)||row.value<low||row.value>high)return [];
   const [when,span]=row.validTime.split("/");const start=Date.parse(when),length=duration(span||"");
   return Number.isFinite(start)&&length>0&&length<=31*24*HOUR?[{start,end:start+length,value:row.value}]:[];
 }).sort((a,b)=>b.start-a.start);
}
const at=(series:Interval[],time:number)=>series.find(x=>time>=x.start&&time<x.end)?.value??null;
function amount(series:Interval[],start:number,end:number):number|null {
 // Integrate the period-total forecast amounts by their overlapping fractions.
 // NWS QPF periods may cross a local midnight; this is an approximate allocation.
 let cursor=start,sum=0;
 while(cursor<end){
   const match=series.find(x=>cursor>=x.start&&cursor<x.end);
   if(!match)return null;
   const cut=Math.min(end,match.end);
   sum+=match.value*(cut-cursor)/(match.end-match.start);cursor=cut;
 }
 return sum;
}
const max=(values:Array<number|null>)=>values.length&&values.every((v):v is number=>v!==null)?Math.max(...values):null;
const min=(values:Array<number|null>)=>values.length&&values.every((v):v is number=>v!==null)?Math.min(...values):null;
const sum=(values:Array<number|null>)=>values.length&&values.every((v):v is number=>v!==null)?values.reduce((a,b)=>a+b,0):null;
export function gardenGridForecast(grid:Grid,timezone:string,now:number){
 const dayFormat=new Intl.DateTimeFormat("en-US",{timeZone:timezone,year:"numeric",month:"2-digit",day:"2-digit"});
 const localDate=(time:number)=>{const p=dayFormat.formatToParts(new Date(time));return ["year","month","day"].map(k=>p.find(x=>x.type===k)?.value).join("-");};
 const temp=intervals(grid,"temperature","wmoUnit:degC",-90,70);
 const apparent=intervals(grid,"apparentTemperature","wmoUnit:degC",-100,100);
 const precipitation=intervals(grid,"quantitativePrecipitation","wmoUnit:mm",0,10000);
 const probability=intervals(grid,"probabilityOfPrecipitation","wmoUnit:percent",0,100);
 const wind=intervals(grid,"windSpeed","wmoUnit:km_h-1",0,350);
 if(!temp.length)throw new Error("Forecast temperatures are missing.");
 const current={temperature_2m:at(temp,now),apparent_temperature:at(apparent,now),wind_speed_10m:at(wind,now)};
 const start=Math.floor(now/HOUR)*HOUR;
 const days=new Map<string,Array<{temperature:number|null;wind:number|null;probability:number|null;rain:number|null}>>();
 for(let i=0;i<8*24;i++){
  const begin=Math.max(now,start+i*HOUR),end=start+(i+1)*HOUR;if(end<=begin)continue;
  const date=localDate(begin);
  if(!days.has(date)){if(days.size===7)break;days.set(date,[]);}
  const mid=(begin+end)/2;
  days.get(date)!.push({temperature:at(temp,mid),wind:at(wind,mid),probability:at(probability,mid),rain:amount(precipitation,begin,end)});
 }
 const daily={time:[] as string[],temperature_2m_max:[] as number[],temperature_2m_min:[] as number[],precipitation_sum:[] as Array<number|null>,precipitation_probability_max:[] as Array<number|null>,wind_speed_10m_max:[] as Array<number|null>};
 for(const [date,rows] of days){
  const high=max(rows.map(r=>r.temperature)),low=min(rows.map(r=>r.temperature));
  // Do not invent high/low from missing hours. A day outside coverage is omitted.
  if(high===null||low===null)continue;
  daily.time.push(date);daily.temperature_2m_max.push(high);daily.temperature_2m_min.push(low);
  daily.precipitation_sum.push(sum(rows.map(r=>r.rain)));
  daily.precipitation_probability_max.push(max(rows.map(r=>r.probability)));
  daily.wind_speed_10m_max.push(max(rows.map(r=>r.wind)));
 }
 if(!daily.time.length)throw new Error("Forecast is incomplete.");
 return {current,daily,currentUnits:{temperature_2m:"°C",apparent_temperature:"°C",wind_speed_10m:"km/h"},dailyUnits:{temperature_2m_max:"°C",temperature_2m_min:"°C",precipitation_sum:"mm",precipitation_probability_max:"%",wind_speed_10m_max:"km/h"}};
}
