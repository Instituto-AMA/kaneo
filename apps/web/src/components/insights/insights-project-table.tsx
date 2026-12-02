import { useTranslation } from "react-i18next";
import icons from "@/constants/project-icons";
import type { WorkspaceInsightsProjectSummary } from "@/types/cycle";

type InsightsProjectTableProps = {
  rows: WorkspaceInsightsProjectSummary[];
  onOpenProjectCycles: (projectId: string) => void;
};

export function InsightsProjectTable({
  rows,
  onOpenProjectCycles,
}: InsightsProjectTableProps) {
  const { t } = useTranslation();

  if (rows.length === 0) return null;

  return (
    <section className="flex flex-col gap-2.5 border-border/70 border-t py-5">
      <h2 className="font-medium text-sm text-foreground">
        {t("workspace:insights.byProject.title")}
      </h2>
      <div className="overflow-x-auto rounded-lg border border-border/80">
        <table className="w-full border-collapse text-left text-[13px]">
          <thead>
            <tr className="border-border/70 border-b bg-muted/30 text-muted-foreground text-xs">
              <th className="px-3.5 py-2 font-medium">
                {t("workspace:insights.byProject.project")}
              </th>
              <th className="px-3.5 py-2 text-right font-medium">
                {t("workspace:insights.byProject.averageVelocity")}
              </th>
              <th className="px-3.5 py-2 text-right font-medium">
                {t("workspace:insights.byProject.completionRate")}
              </th>
              <th className="px-3.5 py-2 text-right font-medium">
                {t("workspace:insights.byProject.carryOverRate")}
              </th>
              <th className="px-3.5 py-2 text-right font-medium">
                {t("workspace:insights.byProject.scopeChange")}
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/60">
            {rows.map((row) => {
              const Icon =
                icons[row.projectIcon as keyof typeof icons] || icons.Layout;
              const signedDelta =
                row.totalScopeChangePoints > 0
                  ? `+${row.totalScopeChangePoints}`
                  : `${row.totalScopeChangePoints}`;
              const signedRate =
                row.scopeChangeRate > 0
                  ? `+${row.scopeChangeRate}%`
                  : `${row.scopeChangeRate}%`;

              return (
                <tr key={row.projectId} className="hover:bg-accent/30">
                  <td className="px-3.5 py-2.5">
                    <button
                      type="button"
                      onClick={() => onOpenProjectCycles(row.projectId)}
                      className="inline-flex items-center gap-2 font-medium text-foreground outline-none hover:text-primary focus-visible:underline"
                    >
                      <Icon className="size-4 shrink-0 text-muted-foreground" />
                      <span>{row.projectName}</span>
                    </button>
                  </td>
                  <td className="px-3.5 py-2.5 text-right tabular-nums">
                    {t("workspace:insights.byProject.pointsValue", {
                      value: row.averageVelocity,
                    })}
                  </td>
                  <td className="px-3.5 py-2.5 text-right tabular-nums">
                    {row.completionRate}%
                  </td>
                  <td className="px-3.5 py-2.5 text-right tabular-nums">
                    {row.carryOverRate}%
                  </td>
                  <td className="px-3.5 py-2.5 text-right text-muted-foreground tabular-nums">
                    <span className="font-medium text-foreground">
                      {t("workspace:insights.byProject.pointsValue", {
                        value: signedDelta,
                      })}
                    </span>{" "}
                    ({signedRate})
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
