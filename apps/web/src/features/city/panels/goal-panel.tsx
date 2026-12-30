import type { City, Me } from "../api";
import { GoalDetails } from "../goal";
import { Panel } from "./panel";

export function GoalPanel({
  city,
  me,
}: {
  city: City;
  me: Me | null | undefined;
}) {
  return (
    <Panel title="Цель компании">
      <GoalDetails goal={city.goal} me={me} />
    </Panel>
  );
}
