import { kv } from "@vercel/kv";
import { customAlphabet } from "nanoid";
import {
  isAbsoluteUrl,
  resolveShareLookupUrl,
  shareApiUrl,
} from "./app-config";

export const IS_SHARE_ENABLED = !!process.env.KV_REST_API_TOKEN;

export interface ShareVideoParams {
  title: string;
  description?: string;
  videoUrl: string;
  thumbnailUrl: string;
  createdAt: number;
  width: number;
  height: number;
}

export interface SharedVideo extends ShareVideoParams {
  id: string;
}

const nanoid = customAlphabet("1234567890abcdefghijklmnopqrstuvwxyz", 10);

// Six months in seconds
const SIX_MONTHS = 60 * 60 * 24 * 30 * 6;

export async function shareVideo(params: ShareVideoParams) {
  const id = nanoid();
  await kv.set(
    `share:${id}`,
    {
      id,
      ...params,
      createdAt: Date.now(),
    },
    {
      ex: SIX_MONTHS,
    },
  );
  return id;
}

export async function fetchSharedVideo(id: string) {
  if (isAbsoluteUrl(shareApiUrl)) {
    const response = await fetch(resolveShareLookupUrl(id), {
      cache: "no-store",
    });

    if (!response.ok) {
      return null;
    }

    return (await response.json()) as SharedVideo;
  }

  return kv.get<SharedVideo>(`share:${id}`);
}
