import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback } from "react";
import useAuth from "@/components/providers/auth-provider/hooks/use-auth";
import { getAdminSystemUpdates } from "@/fetchers/admin/get-admin-system-updates";
import useAdminAccess from "@/hooks/queries/admin/use-admin-access";
import { isSelfUpdateActive } from "./self-update-state";

export const ADMIN_SYSTEM_UPDATES_QUERY_KEY = [
  "admin",
  "system",
  "updates",
] as const;

const IDLE_POLL_MS = 10 * 60 * 1000;
const ACTIVE_POLL_MS = 1_500;

export function useAdminSystemUpdates() {
  const { user } = useAuth();
  const { can } = useAdminAccess();
  const queryClient = useQueryClient();
  const enabled = Boolean(user?.id) && can("system:read");

  const query = useQuery({
    queryKey: ADMIN_SYSTEM_UPDATES_QUERY_KEY,
    queryFn: () => getAdminSystemUpdates(false),
    enabled,
    staleTime: IDLE_POLL_MS,
    refetchInterval: (q) =>
      isSelfUpdateActive(q.state.data) ? ACTIVE_POLL_MS : IDLE_POLL_MS,
  });

  const checkForUpdates = useCallback(async () => {
    if (!enabled) return null;
    const fresh = await getAdminSystemUpdates(true);
    queryClient.setQueryData(ADMIN_SYSTEM_UPDATES_QUERY_KEY, fresh);
    return fresh;
  }, [enabled, queryClient]);

  return {
    ...query,
    enabled,
    checkForUpdates,
  };
}
