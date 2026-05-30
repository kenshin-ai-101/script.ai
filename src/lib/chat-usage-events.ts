/** Dispatched after a chat round is billed so usage UIs can refetch. */
export const CHAT_USAGE_CHANGED_EVENT = "laper:chat-usage-changed";

export function notifyChatUsageChanged() {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new Event(CHAT_USAGE_CHANGED_EVENT));
}
