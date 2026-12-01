import { safeNext } from "../../../../lib/next-path";
import { PlatformLogin } from "./platform-login";

export default async function PlatformLoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const { next } = await searchParams;
  const target = safeNext(next);
  return <PlatformLogin next={target.startsWith("/platform") ? target : "/platform"} />;
}
