import type { OutcomeDocument } from "../../outcome-document";
import { hotelFirstDestination, nycStayAdvice, nycShortStayGuide } from "./destination-packs.ts";
import { tripEventNotices } from "./trip-events.ts";
import {tripNormals} from "./trip-weather.ts";
import { tripTotals } from "./budget.ts";
import type { ResolvedPlace } from "./planner.ts";
import { settleBills, type SharedBill } from "./destinations.ts";

type Guest = { id: string; name: string; rsvp: "Yes" | "Maybe" | "No"; paid: number };
type Event = { day: number; time: string; title: string; note?: string; estimatedCost?: number; bookingUrl?:string; status: string };
type Stay = { name: string; status: string; total: number; url: string; cancellation: string };
type Expense = { label: string; amount: number; paidBy: string };

export type BachelorettePacketState = {
  brideName: string; city: string; startDate: string; endDate: string; vibe: string; place?:ResolvedPlace|null;
  brideTraits: string; mustAvoid: string; guests: Guest[]; events: Event[];
  stayOptions: Stay[]; packing: string[]; packedItems: string[];
  expenses: Expense[]; bills: SharedBill[]; fundHolder: string;
  perPerson: number; contributionTarget: number; shareBalances: boolean;
};

export function buildWeekendDocument(state: BachelorettePacketState): OutcomeDocument {
  const { brideName, city, startDate, endDate, guests, events, stayOptions, packing, bills, fundHolder, shareBalances } = state;
  const planning=tripTotals(guests,state.perPerson,state.contributionTarget);
  const climate=tripNormals(city,startDate,endDate,state.place);
  const dateNotices=tripEventNotices(city,startDate,endDate);
  const hotelFirst=hotelFirstDestination(city);
  const bookingLinks=[...new Map<string,string[]>([...events.filter(event=>event.bookingUrl&&/^https:\/\//i.test(event.bookingUrl)).map((event):[string,string[]]=>[event.bookingUrl!,[event.title,event.bookingUrl!]]),...dateNotices.map((notice):[string,string[]]=>[notice.source,[notice.title+" · official dates",notice.source]]),...(hotelFirst?[[nycShortStayGuide,["NYC rules for short stays",nycShortStayGuide]] as [string,string[]]]:[])]).values()];
  const displayDay=(day:number)=>{
    const time=Date.parse(startDate+"T12:00:00Z")+(day-1)*86400000;
    return Number.isFinite(time)?new Intl.DateTimeFormat("en-US",{weekday:"short",month:"short",day:"numeric",timeZone:"UTC"}).format(new Date(time)):`Day ${day}`;
  };
  const title = brideName === "The bride" ? "The Bachelorette" : `${brideName}’s Bachelorette`;
  const guestName = (id: string) => guests.find((guest) => guest.id === id)?.name || "Former guest";
  const priorContributions = fundHolder ? guests.filter((guest) => guest.id !== fundHolder && guest.paid > 0).map((guest) => ({ from: guest.id, to: fundHolder, cents: Math.round(guest.paid * 100) })) : [];
  return { title, subtitle: `${city} · ${startDate || "Dates to confirm"} — ${endDate}`, sections: [
    ...(dateNotices.length||hotelFirst?[{heading:"What to know before booking",paragraphs:[...(hotelFirst?[nycStayAdvice]:[]),...dateNotices.map(notice=>notice.title+". "+notice.dates+". "+notice.advice)]}]:[]),
    { heading: "The weekend", columns: ["Day", "Time", "Plan", "Est. each (USD)", "Status"], rows: [...events].sort((a, b) => a.day - b.day).map((event) => [displayDay(event.day), event.time, event.title + (event.note ? ` — ${event.note}` : ""), event.estimatedCost ? `$${event.estimatedCost.toFixed(2)}` : "—", event.status]) },
    { heading: "Check or book", paragraphs: ["Ready to book? Check the dates, prices and reservation rules at each place first."],columns:["Idea","Booking or search link"],rows:bookingLinks },
    { heading: "What it'll cost", paragraphs:[`Budget per person: $${state.perPerson.toFixed(2)}. Total for the group: $${planning.groupBudget.toLocaleString("en-US",{minimumFractionDigits:2,maximumFractionDigits:2})} for ${planning.participantCount} people, including anyone who hasn’t confirmed yet. These are estimates, not final bills.`] },
    ...(climate.length?[{heading:"Seasonal weather",paragraphs:climate.map(n=>`${n.month}: ${n.high}°F typical high, ${n.low}°F typical low. ${n.tip} ${n.dataset}. Historical averages, not a forecast.${n.regional?" NASA Langley Research Center POWER regional model data, not a local station; conditions and elevations vary.":""}`)}]:[]),
    { heading: "Stay shortlist", paragraphs: stayOptions.length ? stayOptions.map((stay) => `${stay.name} · ${stay.status} · $${stay.total.toFixed(2)} USD total · ${stay.url}\n${stay.cancellation}`) : ["No place to stay has been picked yet."] },
    { heading: "Packing", paragraphs: packing.length ? packing.map((item) => "☐ " + item) : ["Packing list coming soon."] },
    ...(shareBalances ? [{ heading: "Group and RSVP", columns: ["Guest", "RSVP"], rows: guests.map((guest) => [guest.name, guest.rsvp]) }] : []),
    ...(shareBalances ? [{ heading: "Suggested repayments", paragraphs: [...settleBills(bills, priorContributions).map((split) => `${guestName(split.from)} pays ${guestName(split.to)} $${(split.cents / 100).toFixed(2)} USD`), "Check the numbers before paying. Contributions count toward the balance when you've chosen who's collecting the money."] }] : []),
  ] };
}

export function buildPacketDocument(state: BachelorettePacketState): OutcomeDocument {
  const weekend = buildWeekendDocument(state);
  const { groupBudget, collected, outstanding } = tripTotals(state.guests, state.perPerson, state.contributionTarget);
  const expenseTotal = state.expenses.reduce((sum, expense) => sum + (Number(expense.amount) || 0), 0);
  const guestName = (id: string) => state.guests.find((guest) => guest.id === id)?.name || "Former guest";
  const priorContributions = state.fundHolder ? state.guests.filter((guest) => guest.id !== state.fundHolder && guest.paid > 0).map((guest) => ({ from: guest.id, to: state.fundHolder, cents: Math.round(guest.paid * 100) })) : [];
  return { ...weekend, sections: [
    { heading: "Weekend brief", paragraphs: [`Destination: ${state.city}. Dates: ${state.startDate || "To be decided"} to ${state.endDate || "To be decided"}.`, `Vibe: ${state.vibe}. Bride: ${state.brideTraits || "Not recorded"}. Needs and hard no's: ${state.mustAvoid || "Not recorded"}.`] },
    ...weekend.sections.filter(s=>!["Packing","Group and RSVP","Suggested repayments"].includes(s.heading)),
    { heading: "Budget and contributions", paragraphs: [`Estimated spending limit per person: $${state.perPerson.toFixed(2)}. Working group budget: $${groupBudget.toFixed(2)}.`, `Agreed contribution per person: $${state.contributionTarget.toFixed(2)}. Recorded: $${collected.toFixed(2)}. Requested contributions remaining: $${outstanding.toFixed(2)}.`, `Planned expenses: $${expenseTotal.toFixed(2)}. These are organizer records, not payment confirmations.`], columns: ["Expense", "Amount (USD)", "Paid by"], rows: state.expenses.map((expense) => [expense.label, `$${Number(expense.amount || 0).toFixed(2)}`, expense.paidBy]) },
    { heading: "Bill split suggestions", paragraphs: [...settleBills(state.bills, priorContributions).map((split) => `${guestName(split.from)} pays ${guestName(split.to)} $${(split.cents / 100).toFixed(2)} USD`), "Check each bill with the group before sending money."] },
    { heading: "Group and RSVP", columns: ["Guest", "RSVP"], rows: state.guests.map((guest) => [guest.name, guest.rsvp]) },
    { heading: "Packing list", paragraphs: state.packing.length ? state.packing.map((item) => `${state.packedItems.includes(item) ? "Packed" : "To pack"}: ${item}`) : ["No packing items yet."] },
    { heading: "Before you send or book", paragraphs: ["Before you pay, make sure the group agrees on the plans, the total price, and anything they need to participate."] },
  ] };
}
