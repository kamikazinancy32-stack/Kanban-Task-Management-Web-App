import { Component, inject, output } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { Store } from '@ngrx/store';
import { selectAllBoards } from '../../store/boards/boards.selectors';

@Component({
  selector: 'app-sidebar',
  imports: [RouterLink, RouterLinkActive],
  templateUrl: './sidebar.html',
  styleUrl: './sidebar.css',
})
export class Sidebar {
  private readonly store = inject(Store);

  protected readonly boards = this.store.selectSignal(selectAllBoards);

  /** Tells the parent (App) that the user clicked "Hide Sidebar". */
  readonly hide = output<void>();
}
