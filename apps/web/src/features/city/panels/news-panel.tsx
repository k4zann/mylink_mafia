import type { City, Me } from "../api";
import { NewsList, NewsMeta } from "../news";
import { Panel } from "./panel";

export function NewsPanel({
  city,
  me,
}: {
  city: City;
  me: Me | null | undefined;
}) {
  return (
    <Panel title="Сегодня" subtitle={<NewsMeta />}>
      <NewsList city={city} me={me} />
    </Panel>
  );
}
