type Guest = { rsvp: string; paid: number };
const positive = (n: number) => Number.isFinite(n) ? Math.max(0,n) : 0;
export function tripTotals(guests: Guest[], budget: number, request: number) {
  const active = guests.filter(g => g.rsvp !== "No");
  const collected = active.reduce((sum,g) => sum + positive(g.paid),0);
  return { participantCount:active.length, groupBudget:positive(budget)*active.length, collected, outstanding:Math.max(0,positive(request)*active.length-collected) };
}

// Planning envelopes are not live quotes, actual expenses, or payment requests.
// The contingency stays unallocated. All arithmetic is in integer cents.
export function budgetEnvelope(perPerson:number, count:number) {
  const cents=Math.round(positive(perPerson)*100)*Math.floor(positive(count));
  const lodging=Math.round(cents*.4);
  const food=Math.round(cents*.25);
  const activities=Math.round(cents*.2);
  const transport=Math.round(cents*.05);
  return {lodging:lodging/100,food:food/100,activities:activities/100,transport:transport/100,buffer:(cents-lodging-food-activities-transport)/100};
}
export function initialTripGuests(brideName:string,count:number,id:()=>string) {
  const n=Math.max(1,Math.min(100,Math.floor(count)||1));
  const make=(id:string,name:string,rsvp:"Yes"|"Maybe")=>({id,name,contact:"",rsvp,paid:0,needs:""});
  const bride=brideName.trim()||"The bride";
  if(n===1) return [make("organizer",bride,"Yes")];
  return [make("organizer","Organizer","Yes"),make("bride",bride,"Maybe"),...Array.from({length:n-2},(_,i)=>make(id(),`Guest ${i+3}`,"Maybe"))];
}
