import { useMutation, useQueryClient } from "@tanstack/react-query";
import { RocketIcon } from "lucide-react";
import { useTranslation } from "react-i18next";
import { applyAdminSystemUpdate } from "@/fetchers/admin/apply-admin-system-update";
import type { AdminSystemUpdates } from "@/fetchers/admin/get-admin-system-updates";
import { ADMIN_AUDIT_LOG_QUERY_KEY } from "@/hooks/queries/admin/use-admin-audit-log";
import { ADMIN_SYSTEM_UPDATES_QUERY_KEY } from "@/hooks/queries/admin/use-admin-system-updates";
import { toast } from "@/lib/toast";

export function useApplyAdminSystemUpdate() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (version: string) => applyAdminSystemUpdate(version),
    onSuccess: (selfUpdate, version) => {
      queryClient.setQueryData<AdminSystemUpdates>(
        ADMIN_SYSTEM_UPDATES_QUERY_KEY,
        (current) => (current ? { ...current, selfUpdate } : current),
      );
      void queryClient.invalidateQueries({
        queryKey: ADMIN_SYSTEM_UPDATES_QUERY_KEY,
      });
      void queryClient.invalidateQueries({
        queryKey: ADMIN_AUDIT_LOG_QUERY_KEY,
        refetchType: "all",
      });
      toast.info(
        t("settings:adminSystem.instance.updates.toastStarted", {
          version: selfUpdate.targetVersion ?? version,
        }),
        { icon: RocketIcon },
      );
    },
    onError: (error) => {
      toast.error(
        error instanceof Error && error.message
          ? error.message
          : t("settings:adminSystem.instance.updates.toastError"),
      );
    },
  });
}
