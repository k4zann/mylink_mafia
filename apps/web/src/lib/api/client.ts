import createClient from "openapi-fetch";
import type { paths } from "./schema";

/** For client components. Requests are same-origin, so the session cookie is sent automatically. */
export const api = createClient<paths>();
