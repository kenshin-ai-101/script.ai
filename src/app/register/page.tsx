import { redirect } from "next/navigation";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default async function RegisterPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const params = await searchParams;
  const query = new URLSearchParams({ mode: "register" });

  for (const [key, value] of Object.entries(params)) {
    if (key === "mode") continue;
    if (typeof value === "string") {
      query.set(key, value);
    }
  }

  redirect(`/login?${query.toString()}`);
}
