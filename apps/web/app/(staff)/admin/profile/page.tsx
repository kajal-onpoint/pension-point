import { ProfileScreen } from "./profile-screen";

export default async function ProfilePage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const { tab } = await searchParams;
  return (
    <ProfileScreen initialTab={tab === "branding" || tab === "signatories" ? tab : "profile"} />
  );
}
