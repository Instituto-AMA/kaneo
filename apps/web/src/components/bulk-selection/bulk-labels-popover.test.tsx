import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vite-plus/test";
import { BulkLabelsPopover } from "./bulk-labels-popover";
import { useBulkRequestStore } from "./bulk-request-store";

vi.mock("react-i18next", () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));

afterEach(() => {
  cleanup();
  useBulkRequestStore.setState({ request: null, temporaryTaskId: null });
});

describe("BulkLabelsPopover", () => {
  it("switches between adding and removing labels", async () => {
    const onAdd = vi.fn();
    const onRemove = vi.fn();

    render(
      <BulkLabelsPopover
        addOptions={[
          { value: "l-bug", label: "Bug" },
          { value: "l-docs", label: "Docs" },
        ]}
        removeOptions={[{ value: "l-bug", label: "Bug" }]}
        onAdd={onAdd}
        onRemove={onRemove}
      />,
    );

    act(() => useBulkRequestStore.getState().send("labels", null));

    expect(
      await screen.findByPlaceholderText("tasks:bulk.labelPlaceholder"),
    ).toBeTruthy();

    fireEvent.click(
      screen.getByRole("tab", { name: /tasks:bulk\.labelModeRemove/ }),
    );

    expect(
      await screen.findByPlaceholderText("tasks:bulk.removeLabelPlaceholder"),
    ).toBeTruthy();
    expect(screen.queryByText("Docs")).toBeNull();

    fireEvent.click(screen.getByText("Bug"));
    expect(onRemove).toHaveBeenCalledWith("l-bug");
    expect(onAdd).not.toHaveBeenCalled();
  });

  it("shows empty status when selected tasks have no labels to remove", async () => {
    render(
      <BulkLabelsPopover
        addOptions={[{ value: "l-docs", label: "Docs" }]}
        removeOptions={[]}
        onAdd={vi.fn()}
        onRemove={vi.fn()}
      />,
    );

    act(() => useBulkRequestStore.getState().send("labels", null));
    await screen.findByPlaceholderText("tasks:bulk.labelPlaceholder");

    fireEvent.click(
      screen.getByRole("tab", { name: /tasks:bulk\.labelModeRemove/ }),
    );

    expect(screen.getByText("tasks:bulk.noLabelsToRemove")).toBeTruthy();
  });
});
