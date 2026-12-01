import { getSession } from "../../../lib/api-server";
import { RollList } from "./roll-list";

export default async function RollPage() {
  const s = await getSession();
  const canOpen = s.kind === "ok" && s.me.permissions.includes("roll.prepare");
  return <RollList canOpen={canOpen} />;
}
