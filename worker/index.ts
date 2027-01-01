/** Cloudflare Worker entry point for the vinext-starter template. */
import { handleImageOptimization, DEFAULT_DEVICE_SIZES, DEFAULT_IMAGE_SIZES } from "vinext/server/image-optimization";
import handler from "vinext/server/app-router-entry";
import { stagingGate, privateResponse } from "./staging-gate";

interface Env {
  PEP_RALLY_STAGING_ACCESS_KEY_V2?: string;
  PEP_RALLY_STAGING_LOCKED?: string;
  PEP_RALLY_COMMERCE_MODE?: string;
  NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY?:string;
  CLERK_SECRET_KEY?:string;
  ASSETS: Fetcher;
  DB: D1Database;
  RALLY_UPLOADS: R2Bucket;
  IMAGES: {
    input(stream: ReadableStream): {
      transform(options: Record<string, unknown>): {
        output(options: { format: string; quality: number }): Promise<{ response(): Response }>;
      };
    };
  };
}

interface ExecutionContext {
  waitUntil(promise: Promise<unknown>): void;
  passThroughOnException(): void;
}

// Image security config. SVG sources with .svg extension auto-skip the
// optimization endpoint on the client side (served directly, no proxy).
// To route SVGs through the optimizer (with security headers), set
// dangerouslyAllowSVG: true in next.config.js and uncomment below:
// const imageConfig: ImageConfig = { dangerouslyAllowSVG: true };

const worker = {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const denied=await stagingGate(request,env);
    if(denied)return denied;
    const url = new URL(request.url);

    if (url.pathname === "/_vinext/image") {
      const allowedWidths = [...DEFAULT_DEVICE_SIZES, ...DEFAULT_IMAGE_SIZES];
      return privateResponse(await handleImageOptimization(request, {
        fetchAsset: (path) => env.ASSETS.fetch(new Request(new URL(path, request.url))),
        transformImage: async (body, { width, format, quality }) => {
          const result = await env.IMAGES.input(body).transform(width > 0 ? { width } : {}).output({ format, quality });
          return result.response();
        },
      }, allowedWidths));
    }

    if(request.method==="GET"||request.method==="HEAD"){
      const asset=await env.ASSETS.fetch(request);
      if(asset.status!==404)return privateResponse(asset);
    }
    return privateResponse(await handler.fetch(request, env, ctx));
  },
};

export default worker;
