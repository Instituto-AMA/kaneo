import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vite-plus/test";
import { attachDragToPan } from "./attach-drag-to-pan.js";

function scrollable(element: HTMLElement) {
  element.style.overflowX = "auto";
  element.style.overflowY = "auto";
  Object.defineProperty(element, "scrollWidth", { value: 2000 });
  Object.defineProperty(element, "clientWidth", { value: 500 });
  Object.defineProperty(element, "scrollHeight", { value: 1000 });
  Object.defineProperty(element, "clientHeight", { value: 300 });
  // jsdom does not scroll, so keep the offsets in plain fields.
  for (const key of ["scrollLeft", "scrollTop"]) {
    let value = 0;
    Object.defineProperty(element, key, {
      get: () => value,
      set: (next: number) => {
        value = next;
      },
    });
  }
  return element;
}

function pointer(
  type: string,
  target: EventTarget,
  init: { x: number; y: number; pointerType?: string; button?: number },
) {
  const event = new MouseEvent(type, {
    bubbles: true,
    cancelable: true,
    clientX: init.x,
    clientY: init.y,
    button: init.button ?? 0,
  });
  Object.defineProperty(event, "pointerType", {
    value: init.pointerType ?? "mouse",
  });
  target.dispatchEvent(event);
}

describe("attachDragToPan", () => {
  let surface: HTMLElement;
  let track: HTMLElement;
  let detach: () => void;

  beforeEach(() => {
    surface = scrollable(document.createElement("div"));
    surface.scrollLeft = 300;
    surface.scrollTop = 100;
    track = document.createElement("div");
    surface.append(track);
    document.body.append(surface);
    detach = attachDragToPan(surface);
  });

  afterEach(async () => {
    detach();
    surface.remove();
    // Let a pending click guard from a pan expire before the next test.
    await new Promise((resolve) => setTimeout(resolve, 0));
  });

  it("pans both axes with the pointer and restores the cursor", () => {
    pointer("pointerdown", track, { x: 100, y: 100 });
    pointer("pointermove", window, { x: 60, y: 70 });
    expect(surface.scrollLeft).toBe(340);
    expect(surface.scrollTop).toBe(130);
    expect(surface.dataset.panning).toBe("true");
    expect(document.documentElement.style.cursor).toBe("grabbing");

    pointer("pointerup", window, { x: 60, y: 70 });
    expect(surface.dataset.panning).toBeUndefined();
    expect(document.documentElement.style.cursor).toBe("");
  });

  it("swallows the click that ends a pan but not a plain click", () => {
    const onClick = vi.fn();
    track.addEventListener("click", onClick);

    pointer("pointerdown", track, { x: 100, y: 100 });
    pointer("pointerup", window, { x: 101, y: 100 });
    track.click();
    expect(onClick).toHaveBeenCalledTimes(1);

    pointer("pointerdown", track, { x: 100, y: 100 });
    pointer("pointermove", window, { x: 50, y: 100 });
    pointer("pointerup", window, { x: 50, y: 100 });
    track.click();
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("ignores presses on controls, touch and other buttons", () => {
    const button = document.createElement("button");
    track.append(button);

    pointer("pointerdown", button, { x: 100, y: 100 });
    pointer("pointermove", window, { x: 0, y: 0 });
    pointer("pointerup", window, { x: 0, y: 0 });
    pointer("pointerdown", track, { x: 100, y: 100, pointerType: "touch" });
    pointer("pointermove", window, { x: 0, y: 0 });
    pointer("pointerup", window, { x: 0, y: 0 });
    pointer("pointerdown", track, { x: 100, y: 100, button: 2 });
    pointer("pointermove", window, { x: 0, y: 0 });
    pointer("pointerup", window, { x: 0, y: 0 });

    expect(surface.scrollLeft).toBe(300);
    expect(surface.scrollTop).toBe(100);
  });
});
