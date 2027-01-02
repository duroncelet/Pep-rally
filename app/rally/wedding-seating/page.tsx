import type { Metadata } from "next";
import WeddingWorkspace from "./WeddingWorkspace";

export const metadata: Metadata={title:"Wedding Seating Rally · Pep Rally",description:"Make a wedding seating plan, review table capacities and preferences, then prepare place cards and your guest list.",robots:{index:false,follow:false}};

export default function WeddingSeatingPage(){return <WeddingWorkspace/>;}
