import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable, switchMap } from 'rxjs';
import { API_ENDPOINTS } from './api-config';
import { Board, BoardFormValue, Column, toSlug } from './models';

export type BoardRecord = Omit<Board, 'tasks'>;

@Injectable({ providedIn: 'root' })
export class BoardService {
  private readonly http = inject(HttpClient);

  getBoards(): Observable<BoardRecord[]> {
    return this.http.get<BoardRecord[]>(API_ENDPOINTS.boards);
  }

  createBoard(value: BoardFormValue): Observable<BoardRecord> {
    return this.getBoards().pipe(
      map((boards) => this.toBoardRecord(value, boards)),
      switchMap((board) => this.http.post<BoardRecord>(API_ENDPOINTS.boards, board)),
    );
  }

  updateBoard(board: BoardRecord): Observable<BoardRecord> {
    return this.http.put<BoardRecord>(API_ENDPOINTS.board(board.id), board);
  }

  deleteBoard(boardId: string): Observable<void> {
    return this.http.delete<void>(API_ENDPOINTS.board(boardId));
  }

  private toBoardRecord(value: BoardFormValue, boards: BoardRecord[]): BoardRecord {
    const name = value.name.trim();
    const columns: Column[] = [];

    for (const columnName of value.columns) {
      columns.push({
        id: this.uniqueId(columnName, columns.map((column) => column.id)),
        name: columnName.trim(),
      });
    }

    return {
      id: this.uniqueId(name, boards.map((board) => board.id)),
      name,
      columns,
    };
  }

  private uniqueId(name: string, takenIds: string[]): string {
    const baseId = toSlug(name) || 'untitled';
    let id = baseId;
    let counter = 2;

    while (takenIds.includes(id)) {
      id = `${baseId}-${counter++}`;
    }

    return id;
  }
}
