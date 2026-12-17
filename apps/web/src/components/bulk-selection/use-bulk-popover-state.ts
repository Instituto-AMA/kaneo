import { useCallback, useEffect, useRef, useState } from "react";
import type { BulkPicker } from "./bulk-request-store";
import { useBulkPickerRequest } from "./use-bulk-picker-request";

export type BulkPopoverControlProps = {
  onDismiss?: () => void;
  onOpenStateChange?: (open: boolean) => void;
  disabled?: boolean;
  forceClose?: boolean;
};

type UseBulkPopoverStateOptions = BulkPopoverControlProps & {
  picker?: BulkPicker;
  onOpen?: () => void;
};

export function useBulkPopoverState({
  picker,
  disabled = false,
  forceClose = false,
  onOpen,
  onDismiss,
  onOpenStateChange,
}: UseBulkPopoverStateOptions) {
  const [open, setOpen] = useState(false);
  const openRef = useRef(false);

  const setOpenWithNotify = useCallback(
    (next: boolean) => {
      if (openRef.current === next) return;
      openRef.current = next;
      if (next) onOpen?.();
      setOpen(next);
      onOpenStateChange?.(next);
    },
    [onOpen, onOpenStateChange],
  );

  const { openedByRequest, openedManually } = useBulkPickerRequest(
    picker,
    setOpenWithNotify,
  );

  useEffect(() => {
    if (forceClose && open) {
      setOpenWithNotify(false);
    }
  }, [forceClose, open, setOpenWithNotify]);

  useEffect(() => {
    return () => {
      if (openRef.current) {
        openRef.current = false;
        onOpenStateChange?.(false);
      }
    };
  }, [onOpenStateChange]);

  const onOpenChange = useCallback(
    (next: boolean) => {
      if (next && disabled) return;
      setOpenWithNotify(next);
      if (next) {
        openedManually();
      } else {
        onDismiss?.();
      }
    },
    [disabled, setOpenWithNotify, openedManually, onDismiss],
  );

  const close = useCallback(() => {
    setOpenWithNotify(false);
  }, [setOpenWithNotify]);

  return { open, onOpenChange, close, openedByRequest };
}
