import { Header } from "@/components/Header";

/** Static shell shown while AuthForm loads (client-only bundle). */
export function AuthFormFallback() {
  return (
    <div className="relative min-h-screen w-full overflow-hidden bg-background">
      <div className="relative z-10 flex min-h-screen flex-col">
        <Header />
        <div className="flex flex-1 items-center justify-center px-4 py-8 md:px-12">
          <div className="flex w-full max-w-7xl items-center justify-center gap-24">
            <div className="flex w-96 shrink-0 flex-col justify-center gap-6">
              <div className="h-16 animate-pulse rounded-xl bg-muted" />
              <div className="h-[28rem] animate-pulse rounded-2xl bg-muted" />
            </div>
            <div className="hidden h-[min(80vh,40rem)] w-[clamp(20rem,35.8125rem,35.8125rem)] shrink-0 animate-pulse rounded-2xl bg-muted lg:block" />
          </div>
        </div>
      </div>
    </div>
  );
}
