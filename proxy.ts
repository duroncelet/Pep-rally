import { clerkMiddleware } from "@clerk/nextjs/server";
import { NextResponse, type NextFetchEvent, type NextRequest } from "next/server";
import { accountAuthConfigured } from "./app/account-config";

// Browsing and trying a Rally stays public. Individual APIs enforce identity
// only where a person saves, buys, reviews, or publishes.
const accountMiddleware = clerkMiddleware();
export default function proxy(request: NextRequest, event: NextFetchEvent) {
  return accountAuthConfigured() ? accountMiddleware(request, event) : NextResponse.next();
}

export const config = {
  matcher: [
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    "/(api|trpc)(.*)",
    "/__clerk/(.*)",
  ],
};
