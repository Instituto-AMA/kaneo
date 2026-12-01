import { describe, expect, it } from "vite-plus/test";
import { dependencyOrder } from "./dependency-order";

const m = (id: string, ...blockedBy: string[]) => ({ id, blockedBy });
const ids = (list: { id: string }[]) => list.map((item) => item.id);

describe("dependencyOrder", () => {
  it("keeps the given order when nothing depends on anything", () => {
    expect(ids(dependencyOrder([m("a"), m("b"), m("c")]))).toEqual([
      "a",
      "b",
      "c",
    ]);
  });

  it("moves a blocked milestone right under its blocker", () => {
    expect(
      ids(dependencyOrder([m("piloto"), m("chat"), m("cutover", "piloto")])),
    ).toEqual(["piloto", "cutover", "chat"]);
  });

  it("puts a blocker first even when it was listed later", () => {
    expect(ids(dependencyOrder([m("b", "a"), m("x"), m("a")]))).toEqual([
      "a",
      "b",
      "x",
    ]);
  });

  it("follows a chain to its end before the next branch", () => {
    expect(
      ids(dependencyOrder([m("a"), m("b", "a"), m("c", "a"), m("d", "b")])),
    ).toEqual(["a", "b", "d", "c"]);
  });

  it("waits for every blocker of a milestone", () => {
    expect(ids(dependencyOrder([m("a"), m("c", "a", "b"), m("b")]))).toEqual([
      "a",
      "b",
      "c",
    ]);
  });

  it("ignores blockers that are not in the list", () => {
    expect(ids(dependencyOrder([m("a", "gone"), m("b")]))).toEqual(["a", "b"]);
  });

  it("still lists every milestone of a loop", () => {
    expect(ids(dependencyOrder([m("a", "b"), m("b", "a"), m("c")]))).toEqual([
      "a",
      "b",
      "c",
    ]);
  });
});
