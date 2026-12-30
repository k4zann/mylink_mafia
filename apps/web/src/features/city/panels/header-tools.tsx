"use client";

import { useMe } from "../api";
import { CityNotifications } from "./city-notifications";
import { CitySearch } from "./city-search";

/** Search and notifications, on every page of MyCity. */
export function HeaderTools() {
  const me = useMe().data;
  return (
    <>
      <CitySearch />
      {me && <CityNotifications unread={me.unread} />}
    </>
  );
}
