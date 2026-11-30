export type Priority = 'high' | 'medium' | 'low';

/** A priority to filter tasks by, or 'all' to show every task. */
export type PriorityFilter = Priority | 'all';

export interface Subtask {
  title: string;
  isCompleted: boolean;
}

export interface Task {
  id: string;
  title: string;
  description: string;
  /** The id of the column the task is in. */
  status: string;
  priority: Priority;
  subtasks: Subtask[];
  /** Optional due date in yyyy-mm-dd format, the format used by <input type="date">. */
  dueDate?: string;
}

/** The values the Add Task and Edit Task forms produce. */
export interface TaskFormValue {
  title: string;
  description: string;
  /** The id of the chosen column. */
  status: string;
  priority: Priority;
  /** Empty string when no due date is chosen. */
  dueDate: string;
  /** The subtask titles, in the order they appear in the form. */
  subtasks: string[];
}

/**
 * A column on a board, such as "Todo". The id stays the same if the column
 * is renamed, so tasks keep pointing at the right column.
 */
export interface Column {
  id: string;
  name: string;
}

export interface Board {
  id: string;
  name: string;
  /** The columns, in the order they are displayed. */
  columns: Column[];
  tasks: Task[];
}

/** The values the Add Board form produces. */
export interface BoardFormValue {
  name: string;
  /** The column names, in the order they appear in the form. */
  columns: string[];
}

/** Colors for the dot next to each column title. They repeat after the last one. */
export const COLUMN_COLORS = ['#49C4E5', '#8471F2', '#67E2AE', '#E5A449', '#2A3FDB', '#C36E6E'];

export function getColumnColor(columnIndex: number): string {
  return COLUMN_COLORS[columnIndex % COLUMN_COLORS.length];
}

export const PRIORITY_OPTIONS: { value: Priority; label: string }[] = [
  { value: 'high', label: 'High' },
  { value: 'medium', label: 'Medium' },
  { value: 'low', label: 'Low' },
];

export const PRIORITY_FILTERS: { value: PriorityFilter; label: string }[] = [
  { value: 'all', label: 'All priorities' },
  ...PRIORITY_OPTIONS,
];

/** Checks that a value (for example, from a query parameter) is a valid priority filter. */
export function isPriorityFilter(value: string | null): value is PriorityFilter {
  return PRIORITY_FILTERS.some((option) => option.value === value);
}

export function countCompletedSubtasks(task: Task): number {
  return task.subtasks.filter((subtask) => subtask.isCompleted).length;
}

/**
 * Turns text into a URL-friendly id, for example "Marketing Plan!" -> "marketing-plan".
 * Used for board ids (they appear in the URL) and column ids.
 */
export function toSlug(text: string): string {
  return text
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}
