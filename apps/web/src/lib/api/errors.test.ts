import { describe, expect, it } from "vitest";
import {
  ApiError,
  errorMessage,
  invalidFields,
  unwrap,
} from "@/lib/api/errors";

const validationError = new ApiError(422, {
  detail: [
    { loc: ["body", "email"], msg: "value is not a valid email address" },
  ],
});

describe("errorMessage", () => {
  it("shows the backend's own message", () => {
    const error = new ApiError(401, { detail: "Неверная почта или пароль" });
    expect(errorMessage(error)).toBe("Неверная почта или пароль");
  });

  it("does not show FastAPI's English validation text", () => {
    expect(errorMessage(validationError)).toBe(
      "Проверьте правильность заполнения полей.",
    );
  });

  it.each([
    ["a network failure", new TypeError("fetch failed")],
    ["a response that is not JSON", new ApiError(502, "Bad Gateway")],
  ])("falls back to a general message for %s", (_, error) => {
    expect(errorMessage(error)).toContain("Сервис временно недоступен");
  });
});

describe("invalidFields", () => {
  it("names the rejected fields", () => {
    expect(invalidFields(validationError)).toEqual(["email"]);
  });

  it("is empty when the error has only a message", () => {
    expect(invalidFields(new ApiError(409, { detail: "Уже есть" }))).toEqual(
      [],
    );
  });
});

describe("unwrap", () => {
  it("returns the data of a successful response", async () => {
    const result = { data: { id: 1 }, response: new Response() };
    await expect(unwrap(Promise.resolve(result))).resolves.toEqual({ id: 1 });
  });

  it("throws the status and body of a failed response", async () => {
    const result = {
      error: { detail: "Нет прав" },
      response: new Response(null, { status: 403 }),
    };
    await expect(unwrap(Promise.resolve(result))).rejects.toMatchObject({
      status: 403,
      body: { detail: "Нет прав" },
    });
  });
});
