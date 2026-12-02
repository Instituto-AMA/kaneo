import { UserRound } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { getInitials } from "@/lib/get-initials";
import type { WorkspaceInsightsPersonSummary } from "@/types/cycle";

type InsightsPersonTableProps = {
  rows: WorkspaceInsightsPersonSummary[];
};

export function InsightsPersonTable({ rows }: InsightsPersonTableProps) {
  const { t } = useTranslation();

  if (rows.length === 0) return null;

  return (
    <section className="flex flex-col gap-2.5 border-border/70 border-t py-5">
      <h2 className="font-medium text-sm text-foreground">
        {t("workspace:insights.byPerson.title")}
      </h2>
      <div className="overflow-x-auto rounded-lg border border-border/80">
        <table className="w-full border-collapse text-left text-[13px]">
          <thead>
            <tr className="border-border/70 border-b bg-muted/30 text-muted-foreground text-xs">
              <th className="px-3.5 py-2 font-medium">
                {t("workspace:insights.byPerson.person")}
              </th>
              <th className="px-3.5 py-2 text-right font-medium">
                {t("workspace:insights.byPerson.completedPoints")}
              </th>
              <th className="px-3.5 py-2 text-right font-medium">
                {t("workspace:insights.byPerson.completedTasks")}
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/60">
            {rows.map((row) => {
              const key = row.assigneeId ?? "__unassigned__";
              const label =
                row.assigneeId === null
                  ? t("tasks:popover.assignee.unassigned")
                  : (row.name ?? t("common:people.unknown"));

              return (
                <tr key={key} className="hover:bg-accent/30">
                  <td className="px-3.5 py-2.5">
                    <div className="flex items-center gap-2">
                      {row.assigneeId === null ? (
                        <UserRound className="size-4 shrink-0 text-muted-foreground" />
                      ) : (
                        <Avatar className="size-4 shrink-0">
                          <AvatarImage src={row.image ?? ""} alt="" />
                          <AvatarFallback className="text-[8px]">
                            {getInitials(label)}
                          </AvatarFallback>
                        </Avatar>
                      )}
                      <span className="font-medium text-foreground">
                        {label}
                      </span>
                    </div>
                  </td>
                  <td className="px-3.5 py-2.5 text-right font-medium tabular-nums">
                    {t("tasks:estimate.pointsShort", {
                      count: row.completedPoints,
                    })}
                  </td>
                  <td className="px-3.5 py-2.5 text-right text-muted-foreground tabular-nums">
                    {row.completedTasks}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
