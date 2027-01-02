import type { Metadata } from "next";
import { ClerkProvider } from "@clerk/nextjs";
import "./globals.css";
import { AccountNavigationProvider } from "./AccountNavigation";
import { accountAuthConfigured } from "./account-config";

export const metadata: Metadata = {
  metadataBase: new URL("https://peprally.fun"),
  title: "Pep Rally — The marketplace for everyday mini-apps",
  description: "Small apps for everyday jobs. Try a free planner, make it yours, and keep or share the result.",
  openGraph: { title: "Pep Rally", description: "Working apps for real-life outcomes, made by people who know the problem.", images: ["/og.png"] },
  twitter: { card: "summary_large_image", title: "Pep Rally", description: "Working apps for real-life outcomes, made by people who know the problem.", images: ["/og.png"] },
};
export default function RootLayout({children}:{children:React.ReactNode}) {
  const configured=accountAuthConfigured();
  return <html lang="en"><body>{configured ? <ClerkProvider><AccountNavigationProvider configured>{children}</AccountNavigationProvider></ClerkProvider> : <AccountNavigationProvider configured={false}>{children}</AccountNavigationProvider>}</body></html>;
}
