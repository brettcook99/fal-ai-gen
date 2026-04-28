import { fetchSharedVideo } from "@/lib/share";
import { NextResponse } from "next/server";

type RouteContext = {
  params: {
    id: string;
  };
};

export const GET = async (
  _req: Request,
  { params }: RouteContext,
) => {
  const sharedVideo = await fetchSharedVideo(params.id);

  if (!sharedVideo) {
    return NextResponse.json({ error: "Video not found" }, { status: 404 });
  }

  return NextResponse.json(sharedVideo);
};