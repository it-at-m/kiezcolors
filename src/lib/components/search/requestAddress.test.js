import { afterEach, describe, expect, it, vi } from "vitest";
import requestAddress from "./requestAddress.js";

function mockFetch(response) {
  const fetch = vi.fn().mockResolvedValue(response);
  vi.stubGlobal("fetch", fetch);
  return fetch;
}

describe("requestAddress", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("sends no request without a search text", async () => {
    const fetch = mockFetch();

    expect(await requestAddress("  ")).toEqual([]);
    expect(fetch).not.toHaveBeenCalled();
  });

  it("keeps special characters in the search text", async () => {
    const places = [{ display_name: "Café A & B" }];
    const fetch = mockFetch({ ok: true, json: async () => places });

    expect(await requestAddress("A & B #1")).toEqual(places);
    const url = new URL(fetch.mock.calls[0][0]);
    expect(url.searchParams.get("q")).toBe("a & b #1");
    expect(url.searchParams.get("format")).toBe("json");
  });

  it("fails when the service responds with an error", async () => {
    mockFetch({ ok: false, status: 429 });

    await expect(requestAddress("Pankow")).rejects.toThrow("429");
  });
});
