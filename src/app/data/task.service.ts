import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { concatMap, from, map, Observable, switchMap, throwError, toArray } from 'rxjs';
import { API_ENDPOINTS } from './api-config';
import { Subtask, Task, TaskFormValue } from './models';

export interface TaskRecord extends Omit<Task, 'id'> {
  /** Globally unique JSON Server resource id. */
  id: string;
  /** Board-scoped id used in the existing task routes. */
  taskId: string;
  boardId: string;
}

export interface BoardTask {
  boardId: string;
  task: Task;
}

@Injectable({ providedIn: 'root' })
export class TaskService {
  private readonly http = inject(HttpClient);

  getTasks(boardId: string): Observable<Task[]> {
    return this.http
      .get<TaskRecord[]>(API_ENDPOINTS.tasks, {
        params: new HttpParams().set('boardId', boardId),
      })
      .pipe(map((records) => records.map(toTask)));
  }

  getAllTasks(): Observable<BoardTask[]> {
    return this.http
      .get<TaskRecord[]>(API_ENDPOINTS.tasks)
      .pipe(
        map((records) =>
          records.map((record) => ({ boardId: record.boardId, task: toTask(record) })),
        ),
      );
  }

  createTask(boardId: string, value: TaskFormValue): Observable<Task> {
    return this.getTasks(boardId).pipe(
      map((tasks) => String(Math.max(0, ...tasks.map((task) => Number(task.id))) + 1)),
      switchMap((taskId) => {
        const record = toRecord(boardId, taskId, value, []);
        return this.http.post<TaskRecord>(API_ENDPOINTS.tasks, record).pipe(map(toTask));
      }),
    );
  }

  updateTask(boardId: string, taskId: string, value: TaskFormValue): Observable<Task> {
    return this.findTaskRecord(boardId, taskId).pipe(
      switchMap((record) => {
        if (!record) {
          return throwError(() => new Error('That task could not be found.'));
        }

        const existingTask = toTask(record);
        const updatedRecord = toRecord(boardId, taskId, value, existingTask.subtasks, record.id);
        return this.http
          .put<TaskRecord>(API_ENDPOINTS.task(record.id), updatedRecord)
          .pipe(map(toTask));
      }),
    );
  }

  deleteTask(boardId: string, taskId: string): Observable<void> {
    return this.findTaskRecord(boardId, taskId).pipe(
      switchMap((record) =>
        record
          ? this.http.delete<void>(API_ENDPOINTS.task(record.id))
          : throwError(() => new Error('That task could not be found.')),
      ),
    );
  }

  deleteTasksForBoard(boardId: string): Observable<void> {
    return this.http
      .get<TaskRecord[]>(API_ENDPOINTS.tasks, {
        params: new HttpParams().set('boardId', boardId),
      })
      .pipe(
        switchMap((records) =>
          from(records).pipe(
            concatMap((record) => this.http.delete<void>(API_ENDPOINTS.task(record.id))),
            toArray(),
            map(() => undefined),
          ),
        ),
      );
  }

  private findTaskRecord(boardId: string, taskId: string): Observable<TaskRecord | undefined> {
    return this.http
      .get<TaskRecord[]>(API_ENDPOINTS.tasks, {
        params: new HttpParams().set('boardId', boardId).set('taskId', taskId),
      })
      .pipe(map((records) => records[0]));
  }
}

function toTask(record: TaskRecord): Task {
  const { taskId, boardId: _boardId, ...task } = record;
  return { ...task, id: taskId };
}

function toRecord(
  boardId: string,
  taskId: string,
  value: TaskFormValue,
  previousSubtasks: Subtask[],
  resourceId = `${boardId}-${taskId}`,
): TaskRecord {
  return {
    id: resourceId,
    taskId,
    boardId,
    title: value.title.trim(),
    description: value.description.trim(),
    status: value.status,
    priority: value.priority,
    dueDate: value.dueDate || undefined,
    subtasks: value.subtasks.map((subtaskTitle) => {
      const title = subtaskTitle.trim();
      const previous = previousSubtasks.find((subtask) => subtask.title === title);
      return { title, isCompleted: previous?.isCompleted ?? false };
    }),
  };
}
