import { OrganisationScreen } from "./organisation-screen";

export default async function OrganisationPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const { tab } = await searchParams;
  return (
    <OrganisationScreen
      initialTab={tab === "offices" || tab === "designations" ? tab : "departments"}
    />
  );
}
