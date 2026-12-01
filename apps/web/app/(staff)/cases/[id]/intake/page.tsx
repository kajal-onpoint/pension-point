import { IntakeEdit } from "./intake-edit";

export default async function CaseIntakePage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ step?: string }>;
}) {
  const { id } = await params;
  const { step } = await searchParams;
  return <IntakeEdit id={id} {...(step ? { step } : {})} />;
}
