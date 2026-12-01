import { getSession } from "../../../../lib/api-server";
import { CaseList } from "../case-list";

export default async function AllCasesPage() {
  const s = await getSession();
  const canCreate = s.kind === "ok" && s.me.permissions.includes("case.create");
  return <CaseList view="all" canCreate={canCreate} />;
}
