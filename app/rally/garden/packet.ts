import type { OutcomeDocument } from "../../outcome-document";
import type { GrowingProfile } from "./planting";
import type { Timings } from "./PlantingCalendar";
import { californiaPlantingSource,regionalWindow,suggestedCaliforniaRegion } from "./regional-calendar.ts";
import { gridSize, plotSummary, type Plot } from "./plots.ts";

type GardenTask = { text: string; done: boolean; timing: string };
type GardenWeather = { fetchedAt?: string; place: { name: string; region?: string }; source: string };
export type GardenPacketState = {
  growingProfile: GrowingProfile; timings: Timings; plots: Plot[]; location: string;
  space: string; sun: string; watering: string; goal: string; crops: string[];
  tasks: GardenTask[]; weatherActions: string[]; weather: GardenWeather | null;
};

export function buildGardenDocument(state: GardenPacketState): OutcomeDocument {
  const { location, sun, plots, weatherActions, tasks, growingProfile, timings } = state;
  const region=growingProfile.californiaRegion==="none"?null:growingProfile.californiaRegion||suggestedCaliforniaRegion(location);
  const regionalNotes=region?state.crops.flatMap(crop=>{const w=regionalWindow(region,crop);return w?[crop+": "+w.method.toLowerCase()+" "+w.label+"."]:[]}):[];
  return { title: "My garden", subtitle: `${location} · ${sun} · ${plots.length} plots`, sections: [
    { heading: "This week", paragraphs: [...weatherActions, ...tasks.filter((task) => !task.done).map((task) => `${task.text} — ${task.timing}`)] },
    ...plots.map((plot) => ({ heading: plot.name, paragraphs: [`${plot.kind} · ${plot.length} × ${plot.width} ft. Crop groups, not plant counts. Check variety spacing before planting.`], grid: { columns: gridSize(plot).columns, cells: plot.zones } })),
    ...(regionalNotes.length?[{heading:"Local planting guide",paragraphs:[`Approximate UC planting windows for California's ${region}. Check your local weather and soil before planting.`,...regionalNotes, "Source: "+californiaPlantingSource]}]:[]),
    { heading: "My planting calendar", paragraphs: [`Zone: ${growingProfile.zone || "not confirmed"}. Last frost: ${growingProfile.lastFrost || "not confirmed"}. First frost: ${growingProfile.firstFrost || "not confirmed"}.`, `Source: ${growingProfile.source || "not recorded"}. These are gardener-recorded dates, not guarantees or an automatic local lookup.`, ...Object.entries(timings).map(([crop, timing]) => `${crop}: outdoor target ${timing.outdoor || "not set"}; planted ${timing.planted || "not recorded"}; packet harvest range ${timing.minDays || "?"}–${timing.maxDays || "?"} days.`)] },
  ] };
}

function careAndForecast(state: GardenPacketState): OutcomeDocument["sections"] {
  return [
    { heading: "Care board", paragraphs: state.tasks.length ? state.tasks.map((task) => `${task.done ? "Done" : "To do"}: ${task.text} - ${task.timing}`) : ["No tasks yet."] },
    { heading: "Forecast note", paragraphs: state.weather ? [`Forecast for ${state.weather.place.name}${state.weather.place.region ? ", " + state.weather.place.region : ""}, loaded ${state.weather.fetchedAt || "during this session"}. Source: ${state.weather.source}.`, "Forecasts change; refresh in the live garden before making a weather-dependent decision."] : ["No current forecast was loaded. Open the Weather & care tab to check it before planting."] },
  ];
}

export function buildGardenPacket(state: GardenPacketState): OutcomeDocument {
  const garden = buildGardenDocument(state);
  const summary = plotSummary(state.plots, state.crops);
  return { ...garden, sections: [
    { heading: "Season plan", paragraphs: [`Location: ${state.location}. Growing setup: ${state.space}. Plot footprint: ${summary.area} sq ft.`, `Sun: ${state.sun}. Watering: ${state.watering}. Goal: ${state.goal}.`, `Selected crops: ${state.crops.join(", ") || "None yet"}. Not placed: ${summary.unassigned.join(", ") || "None"}.`, "Crop groups are not plant counts. Confirm variety spacing, soil safety, and planting dates with a local extension or nursery."] },
    ...garden.sections,
    ...careAndForecast(state),
  ] };
}

export function buildGardenDashboard(state: GardenPacketState): OutcomeDocument {
  const garden = buildGardenDocument(state);
  return { ...garden, sections: [...garden.sections, ...careAndForecast(state)] };
}
