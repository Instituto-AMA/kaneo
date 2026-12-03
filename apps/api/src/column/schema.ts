import { z } from "../openapi";

export const projectIdParam = z.object({ projectId: z.string() });

export const columnParam = z.object({ id: z.string() });

export const deleteColumnQuery = z.object({
  deleteTasks: z.enum(["true", "false"]).optional().openapi({
    description:
      "Set to true to permanently delete all tasks in the column along with the column.",
  }),
  moveToColumnId: z.string().min(1).optional().openapi({
    description:
      "Move all tasks in the column to another column of the same project before deleting it.",
  }),
});

export const createColumnBody = z.object({
  name: z.string(),
  icon: z.string().optional(),
  color: z.string().optional(),
  isFinal: z.boolean().optional(),
});

export const updateColumnBody = z.object({
  name: z.string().optional(),
  icon: z.string().nullable().optional(),
  color: z.string().nullable().optional(),
  isFinal: z.boolean().optional(),
});

export const reorderColumnsBody = z.object({
  columns: z.array(z.object({ id: z.string(), position: z.number() })).openapi({
    description:
      "Every column keeps its new position. Columns from another project are rejected.",
  }),
});
