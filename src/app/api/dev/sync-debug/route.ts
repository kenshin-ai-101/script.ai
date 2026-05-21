import { NextResponse } from "next/server";

import { getAppStorageProfile } from "@/lib/app-storage";

/** Dev-only: compare server env vs what the client bundle should use. */
export async function GET() {
  if (process.env.NODE_ENV === "production") {
    return NextResponse.json({ error: "Not available" }, { status: 404 });
  }

  const profile = getAppStorageProfile();
  return NextResponse.json({
    nodeEnv: process.env.NODE_ENV,
    loroSyncUrl: profile.loroSyncUrl,
    scripts: profile.scripts,
    mode: profile.mode,
    laperApiUrl: profile.laperApiUrl,
    hint:
      "Open the script page and check the browser console for [laper] script sync and [lorosync] connecting. The lorosync terminal should log [lorosync] upgrade on every WebSocket attempt.",
  });
}
