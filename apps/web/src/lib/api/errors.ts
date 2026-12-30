export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly body: unknown,
  ) {
    super(`API responded with ${status}`);
  }
}

/** Returns the response data, or throws ApiError so TanStack Query sees the failure. */
export async function unwrap<T>(
  request: Promise<{ data?: T; error?: unknown; response: Response }>,
): Promise<T> {
  const { data, error, response } = await request;
  if (!response.ok) throw new ApiError(response.status, error);
  return data as T;
}

function detailOf(error: unknown): unknown {
  if (!(error instanceof ApiError)) return undefined;
  const { body } = error;
  return typeof body === "object" && body !== null && "detail" in body
    ? body.detail
    : undefined;
}

export function errorMessage(error: unknown): string {
  const detail = detailOf(error);
  if (typeof detail === "string") return detail;
  // FastAPI's own validation messages are in English, so they are not shown.
  if (Array.isArray(detail)) return "Проверьте правильность заполнения полей.";
  return "Сервис временно недоступен. Попробуйте ещё раз позже.";
}

/** Names of the body fields rejected by FastAPI's validation (`loc` is ["body", "email"]). */
export function invalidFields(error: unknown): string[] {
  const detail = detailOf(error);
  if (!Array.isArray(detail)) return [];
  return detail.flatMap((item: { loc?: unknown[] }) =>
    typeof item?.loc?.[1] === "string" ? [item.loc[1]] : [],
  );
}
