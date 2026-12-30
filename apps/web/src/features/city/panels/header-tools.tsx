"use client";

import { useMe } from "../api";
import { CityNotifications } from "./city-notifications";
import { CitySearch } from "./city-search";
import { NewsButton } from "./news-button";

/** Search, news and notifications, on every page of MyCity. */
export function HeaderTools() {
  const me = useMe().data;
  return (
    <>
      <CitySearch />
      <NewsButton />
      {me && <CityNotifications unread={me.unread} />}
    </>
  );
}
