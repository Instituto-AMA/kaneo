import { client } from "@kaneo/libs";

import { HttpError } from "@/lib/http-error";

export type DeleteColumnInput = {
  deleteTasks?: boolean;
  moveToColumnId?: string;
};

async function deleteColumn(id: string, options?: DeleteColumnInput) {
  const query: { deleteTasks?: "true" | "false"; moveToColumnId?: string } = {};
  if (options?.deleteTasks) {
    query.deleteTasks = "true";
  }
  if (options?.moveToColumnId) {
    query.moveToColumnId = options.moveToColumnId;
  }

  const response = await client.column[":id"].$delete({
    param: { id },
    query,
  });

  if (!response.ok) {
    throw await HttpError.fromResponse(response);
  }

  return response.json();
}

export default deleteColumn;
