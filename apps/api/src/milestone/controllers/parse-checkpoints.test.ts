import { HTTPException } from "hono/http-exception";
import { describe, expect, it } from "vite-plus/test";
import { parseCheckpoints } from "./parse-checkpoints";

describe("parseCheckpoints", () => {
  it("keeps ids, gives new ones and sorts by date", () => {
    const parsed = parseCheckpoints([
      { name: "Cutover", date: "2026-12-20" },
      { id: "keep", name: "Migration", date: "2026-12-01T12:00:00Z" },
    ]);

    expect(parsed.map(({ name }) => name)).toEqual(["Migration", "Cutover"]);
    expect(parsed[0]?.id).toBe("keep");
    expect(parsed[0]?.date).toBe("2026-12-01T12:00:00.000Z");
    expect(parsed[1]?.date).toBe("2026-12-20T12:00:00.000Z");
    expect(parsed[1]?.id).toMatch(/^[a-z0-9]{10,}$/);
  });

  it("rejects a missing or invalid date", () => {
    expect(() => parseCheckpoints([{ name: "A", date: "" }])).toThrow(
      HTTPException,
    );
    expect(() => parseCheckpoints([{ name: "A", date: "nope" }])).toThrow(
      HTTPException,
    );
  });
});
