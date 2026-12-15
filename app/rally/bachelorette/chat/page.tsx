import type { Metadata } from "next";
import TripChat from "./TripChat";
import "./trip-chat.css";

export const metadata: Metadata = {
  title: "Private Trip Chat | Pep Rally",
  robots: { index: false, follow: false },
};
export default function ChatPage() { return <TripChat />; }
