"use client";

const CHANNEL_NAME = "laper-loro-tab-v1";

export type LoroTabMessage = {
  type: "script-flush";
  userId: string;
  projectId: string;
  at: number;
};

let channel: BroadcastChannel | null = null;

function getChannel() {
  if (typeof window === "undefined" || !("BroadcastChannel" in window)) {
    return null;
  }
  if (!channel) {
    channel = new BroadcastChannel(CHANNEL_NAME);
  }
  return channel;
}

export function broadcastScriptFlush(userId: string, projectId: string) {
  const ch = getChannel();
  if (!ch) return;
  const msg: LoroTabMessage = {
    type: "script-flush",
    userId,
    projectId,
    at: Date.now(),
  };
  ch.postMessage(msg);
}

export function subscribeScriptFlush(
  handler: (msg: LoroTabMessage) => void,
): () => void {
  const ch = getChannel();
  if (!ch) return () => {};

  const listener = (event: MessageEvent<LoroTabMessage>) => {
    if (event.data?.type === "script-flush") {
      handler(event.data);
    }
  };
  ch.addEventListener("message", listener);
  return () => ch.removeEventListener("message", listener);
}
