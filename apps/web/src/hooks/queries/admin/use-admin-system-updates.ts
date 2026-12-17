import {
  keepPreviousData,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { useCallback } from "react";
import useAuth from "@/components/providers/auth-provider/hooks/use-auth";
import {
  type AdminSystemUpdates,
  getAdminSystemUpdates,
} from "@/fetchers/admin/get-admin-system-updates";
import useAdminAccess from "@/hooks/queries/admin/use-admin-access";
import {
  isSelfUpdateActive,
  isUpdateModalControllingPoll,
  mergeSystemUpdates,
} from "./self-update-state";

export const ADMIN_SYSTEM_UPDATES_QUERY_KEY = [
  "admin",
  "system",
  "updates",
] as const;

const IDLE_POLL_MS = 10 * 60 * 1000;
const BACKGROUND_ACTIVE_POLL_MS = 3_000;

export function useAdminSystemUpdates() {
  const { user } = useAuth();
  const { can } = useAdminAccess();
  const queryClient = useQueryClient();
  const enabled = Boolean(user?.id) && can("system:read");

  const query = useQuery({
    queryKey: ADMIN_SYSTEM_UPDATES_QUERY_KEY,
    queryFn: async () => {
      const incoming = await getAdminSystemUpdates(false);
      const previous = queryClient.getQueryData<AdminSystemUpdates>(
        ADMIN_SYSTEM_UPDATES_QUERY_KEY,
      );
      return mergeSystemUpdates(previous, incoming);
    },
    enabled,
    staleTime: IDLE_POLL_MS,
    placeholderData: keepPreviousData,
    refetchInterval: (q) => {
      if (isUpdateModalControllingPoll()) return false;
      return isSelfUpdateActive(q.state.data)
        ? BACKGROUND_ACTIVE_POLL_MS
        : IDLE_POLL_MS;
    },
  });

  const checkForUpdates = useCallback(async () => {
    if (!enabled) return null;
    const incoming = await getAdminSystemUpdates(true);
    const previous = queryClient.getQueryData<AdminSystemUpdates>(
      ADMIN_SYSTEM_UPDATES_QUERY_KEY,
    );
    const merged = mergeSystemUpdates(previous, incoming);
    queryClient.setQueryData(ADMIN_SYSTEM_UPDATES_QUERY_KEY, merged);
    return merged;
  }, [enabled, queryClient]);

  return {
    ...query,
    enabled,
    checkForUpdates,
  };
}
