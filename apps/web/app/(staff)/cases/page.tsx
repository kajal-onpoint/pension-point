import { getSession } from "../../../lib/api-server";
import { CaseList } from "./case-list";

export default async function MyQueuePage() {
  const s = await getSession();
  const canCreate = s.kind === "ok" && s.me.permissions.includes("case.create");
  return <CaseList view="queue" canCreate={canCreate} />;
}
