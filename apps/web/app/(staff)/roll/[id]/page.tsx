import { RollDetail } from "./roll-detail";

export default async function RollMonthPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <RollDetail id={id} />;
}
