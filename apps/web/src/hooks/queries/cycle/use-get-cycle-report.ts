import { keepPreviousData, useQuery } from "@tanstack/react-query";
import getCycleReport from "@/fetchers/cycle/get-cycle-report";

function useGetCycleReport(cycleId: string | undefined) {
  return useQuery({
    queryKey: ["cycle-report", cycleId],
    queryFn: () => getCycleReport({ cycleId: cycleId ?? "" }),
    enabled: Boolean(cycleId),
    placeholderData: keepPreviousData,
  });
}

export default useGetCycleReport;
