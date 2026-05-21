/**
 * Injects public env into the page before client components hydrate.
 * Fixes stale NEXT_PUBLIC_* in Turbopack client chunks after .env.local changes.
 */
export function PublicEnvBootstrap() {
  const payload = {
    loroSyncUrl: process.env.NEXT_PUBLIC_LORO_SYNC_URL?.trim() || null,
    laperApiUrl: process.env.NEXT_PUBLIC_LAPER_API_URL?.trim() || null,
    appStorageMode: process.env.NEXT_PUBLIC_APP_STORAGE_MODE?.trim() || null,
  };

  return (
    <script
      dangerouslySetInnerHTML={{
        __html: `window.__LAPER_PUBLIC_ENV__=${JSON.stringify(payload)};`,
      }}
    />
  );
}
