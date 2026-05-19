import { AuthForm } from "@/components/auth/AuthForm";

type SearchParams = Promise<{ next?: string; auth?: string; mode?: string }>;

export default async function LoginPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const params = await searchParams;
  const initialMode = params.mode === "register" ? "register" : "login";
  const nextPath = params.next?.startsWith("/") ? params.next : undefined;

  return (
    <AuthForm
      initialMode={initialMode}
      nextPath={nextPath}
      authError={params.auth === "error"}
    />
  );
}
