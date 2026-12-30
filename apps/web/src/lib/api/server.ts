import createClient from "openapi-fetch";
import type { paths } from "./schema";
import { API_URL } from "./url";

/** For server components. The caller must forward the user's cookie. */
export const serverApi = createClient<paths>({ baseUrl: API_URL });
