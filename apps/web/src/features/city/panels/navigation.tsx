"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import type { ComponentProps } from "react";

/**
 * Inside /city only the panel changes, so the address is changed in the browser
 * and the page is not asked from the server again.
 */
function changeHere(href: string, replace = false): boolean {
  const { pathname, search, origin } = window.location;
  if (pathname !== "/city" || new URL(href, origin).pathname !== "/city")
    return false;
  if (href !== pathname + search)
    window.history[replace ? "replaceState" : "pushState"](null, "", href);
  return true;
}

export function useGoTo() {
  const router = useRouter();
  return (href: string, { replace = false } = {}) => {
    if (!changeHere(href, replace)) router.push(href);
  };
}

/** A link that opens a panel without loading the page when the city is already open. */
export function CityLink({
  href,
  ...props
}: Omit<ComponentProps<typeof Link>, "href" | "onNavigate"> & {
  href: string;
}) {
  return (
    <Link
      href={href}
      onNavigate={(event) => {
        if (changeHere(href)) event.preventDefault();
      }}
      {...props}
    />
  );
}
