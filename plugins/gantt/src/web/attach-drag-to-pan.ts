/** Controls that keep their own pointer behaviour: a press there never pans. */
const INTERACTIVE =
  'button, a, input, textarea, select, label, [role="button"], [role="slider"], [role="option"], [contenteditable="true"], [data-no-pan]';

/** Movement, in pixels, before a press becomes a pan rather than a click. */
const PAN_THRESHOLD = 4;

type Axis = "x" | "y";

function scrollsOn(element: HTMLElement, axis: Axis): boolean {
  const style = getComputedStyle(element);
  const overflow = axis === "x" ? style.overflowX : style.overflowY;
  if (overflow !== "auto" && overflow !== "scroll") return false;
  return axis === "x"
    ? element.scrollWidth > element.clientWidth
    : element.scrollHeight > element.clientHeight;
}

function scrollParent(
  from: HTMLElement,
  boundary: HTMLElement,
  axis: Axis,
): HTMLElement | null {
  for (let node: HTMLElement | null = from; node; node = node.parentElement) {
    if (scrollsOn(node, axis)) return node;
    if (node === boundary) break;
  }
  return null;
}

/**
 * Lets a mouse press on the empty part of `surface` grab the timeline and
 * move it: dragging pans the nearest horizontal and vertical scroll areas
 * with the pointer, the way a map does. Touch already scrolls natively, and
 * presses on bars, buttons and links keep their own behaviour. A press that
 * moved swallows the click that follows, so panning never opens anything.
 * Returns the function that removes the listeners. Kept in step with the
 * core app copy in `apps/web/src/components/timeline/attach-drag-to-pan.ts`;
 * a plugin cannot import from the app.
 */
export function attachDragToPan(surface: HTMLElement): () => void {
  let cleanupPan: (() => void) | null = null;

  const onPointerDown = (event: PointerEvent) => {
    if (event.button !== 0 || event.pointerType === "touch") return;
    const target = event.target;
    if (!(target instanceof HTMLElement)) return;
    if (target.closest(INTERACTIVE)) return;

    const horizontal = scrollParent(target, surface, "x");
    const vertical = scrollParent(target, surface, "y");
    if (!horizontal && !vertical) return;

    const startX = event.clientX;
    const startY = event.clientY;
    // Pan by the movement since the last event rather than from the start:
    // the timeline may grow at its left edge mid-drag and shift scrollLeft.
    let lastX = startX;
    let lastY = startY;
    const root = document.documentElement;
    const previousCursor = root.style.cursor;
    const previousSelect = root.style.userSelect;
    let panning = false;

    const onPointerMove = (moveEvent: PointerEvent) => {
      const dx = moveEvent.clientX - startX;
      const dy = moveEvent.clientY - startY;
      if (!panning) {
        if (Math.hypot(dx, dy) < PAN_THRESHOLD) return;
        panning = true;
        surface.dataset.panning = "true";
        root.style.cursor = "grabbing";
        root.style.userSelect = "none";
      }
      moveEvent.preventDefault();
      if (horizontal) horizontal.scrollLeft -= moveEvent.clientX - lastX;
      if (vertical) vertical.scrollTop -= moveEvent.clientY - lastY;
      lastX = moveEvent.clientX;
      lastY = moveEvent.clientY;
    };

    const swallowClick = (clickEvent: MouseEvent) => {
      clickEvent.preventDefault();
      clickEvent.stopPropagation();
    };

    const finish = () => {
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", finish);
      window.removeEventListener("pointercancel", finish);
      cleanupPan = null;
      if (!panning) return;
      delete surface.dataset.panning;
      root.style.cursor = previousCursor;
      root.style.userSelect = previousSelect;
      // The click fires right after pointerup; drop it once, then stop
      // listening in case it never comes.
      window.addEventListener("click", swallowClick, {
        capture: true,
        once: true,
      });
      window.setTimeout(
        () => window.removeEventListener("click", swallowClick, true),
        0,
      );
    };

    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", finish);
    window.addEventListener("pointercancel", finish);
    cleanupPan = finish;
  };

  surface.addEventListener("pointerdown", onPointerDown);
  return () => {
    surface.removeEventListener("pointerdown", onPointerDown);
    cleanupPan?.();
  };
}
