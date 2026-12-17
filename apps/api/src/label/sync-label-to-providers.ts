import { syncLabelToGitea } from "../plugins/gitea/utils/sync-label-to-gitea";
import { syncLabelToGitHub } from "../plugins/github/utils/sync-label-to-github";
import { syncLabelToGitlab } from "../plugins/gitlab/utils/sync-label-to-gitlab";

export function syncLabelToProviders(
  taskId: string,
  name: string,
  color: string,
) {
  syncLabelToGitHub(taskId, name, color).catch((error) => {
    console.error("Failed to sync label to GitHub:", error);
  });
  syncLabelToGitea(taskId, name, color).catch((error) => {
    console.error("Failed to sync label to Gitea:", error);
  });
  syncLabelToGitlab(taskId, name, color).catch((error) => {
    console.error("Failed to sync label to GitLab:", error);
  });
}
