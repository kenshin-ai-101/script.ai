/**
 * Prints Laper API routes implemented by the built-in server (for smoke tests).
 */
const routes = [
  "projects/list",
  "projects/recents",
  "projects/detail",
  "projects/create",
  "projects/update",
  "projects/delete",
  "projects/record-open",
  "subscription/status",
  "subscription/list",
  "trash/list",
  "trash/restore",
  "trash/empty",
  "user/credits/balance",
  "user/credits/list",
  "user/referral/info",
  "user/referral/redeem",
  "user/referral/list",
  "community/project/list",
  "community/project/detail",
  "community/like",
  "community/unlike",
  "community/copy",
  "community/comment/list",
  "community/comment/create",
  "community/comment/delete",
  "ai/design/list",
  "ai/design/retry",
  "ai/design/delete",
];

console.log(`Built-in Laper API: ${routes.length} POST routes under /api/v1/`);
for (const r of routes) console.log(`  POST /api/v1/${r}`);
