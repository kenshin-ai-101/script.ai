/** Static shell shown while AuthForm loads (client-only bundle). */
export function AuthFormFallback() {
  return (
    <div className="relative h-screen w-screen overflow-hidden bg-background">
      <div className="absolute inset-0 z-10 flex items-center justify-center">
        <div className="flex h-full w-full max-w-7xl items-center justify-center gap-24 px-12">
          <div className="flex w-96 shrink-0 flex-col justify-center gap-6">
            <div className="h-16 animate-pulse rounded-xl bg-muted" />
            <div className="h-[28rem] animate-pulse rounded-2xl bg-muted" />
          </div>
          <div className="hidden h-[min(80vh,40rem)] w-[clamp(20rem,35.8125rem,35.8125rem)] shrink-0 animate-pulse rounded-2xl bg-muted lg:block" />
        </div>
      </div>
    </div>
  );
}
