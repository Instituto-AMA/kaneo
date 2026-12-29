import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vite-plus/test";
import { BulkParentPopover } from "./bulk-parent-popover";
import { useBulkRequestStore } from "./bulk-request-store";

vi.mock("react-i18next", () => ({
  useTranslation: () => ({
    t: (key: string, values?: { title?: string }) =>
      values?.title ? `${key}:${values.title}` : key,
  }),
}));

afterEach(() => {
  cleanup();
  useBulkRequestStore.setState({ request: null, temporaryTaskId: null });
});

async function openPopover(canCreate = true) {
  const onSelect = vi.fn();
  const onCreate = vi.fn();
  render(
    <BulkParentPopover
      candidates={[
        { id: "t1", label: "INS-1 Login" },
        { id: "t2", label: "INS-2 Billing" },
      ]}
      canCreate={canCreate}
      onSelect={onSelect}
      onCreate={onCreate}
    />,
  );
  act(() => useBulkRequestStore.getState().send("parent", null));
  const input = await screen.findByPlaceholderText(
    "tasks:bulk.parentPlaceholder",
  );
  return { input, onSelect, onCreate };
}

describe("BulkParentPopover", () => {
  it("adopts the selection into an existing task", async () => {
    const { onSelect } = await openPopover();

    fireEvent.click(screen.getByText("INS-2 Billing"));

    expect(onSelect).toHaveBeenCalledWith("t2");
  });

  it("offers to lift the selection back to top level", async () => {
    const { onSelect } = await openPopover();

    fireEvent.click(screen.getByText("tasks:bulk.removeParent"));

    expect(onSelect).toHaveBeenCalledWith(null);
  });

  it("creates a new parent named after the search text", async () => {
    const { input, onCreate, onSelect } = await openPopover();
    expect(screen.queryByText(/tasks:bulk.createParent/)).toBeNull();

    fireEvent.change(input, { target: { value: "  Checkout  " } });
    fireEvent.click(screen.getByText("tasks:bulk.createParent:Checkout"));

    expect(onCreate).toHaveBeenCalledWith("Checkout");
    expect(onSelect).not.toHaveBeenCalled();
  });

  it("hides the create option from people who cannot create tasks", async () => {
    const { input } = await openPopover(false);

    fireEvent.change(input, { target: { value: "Checkout" } });

    expect(screen.queryByText(/tasks:bulk.createParent/)).toBeNull();
  });
});
