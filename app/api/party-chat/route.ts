import { auth } from "@clerk/nextjs/server";
import { env } from "cloudflare:workers";
import { accountAuthConfigured } from "../../account-config";
import { chatGPTSignInPath } from "../../chatgpt-auth";
import { createTripChat } from "./handler";

export const dynamic = "force-dynamic";

const handlers = createTripChat({
  db: () => env.DB,
  userId: async () => accountAuthConfigured() ? (await auth()).userId : null,
  signIn: chatGPTSignInPath("/rally/bachelorette/chat"),
});
export const GET = handlers.GET;
export const POST = handlers.POST;
