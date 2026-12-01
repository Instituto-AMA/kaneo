/**
 * A named date inside a milestone, such as "Migration starts" halfway
 * through a pilot. It may fall before the start or after the target date.
 * `date` is an ISO 8601 date-time.
 */
export type MilestoneCheckpoint = {
  id: string;
  name: string;
  date: string;
};
