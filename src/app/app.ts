import { Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Store } from '@ngrx/store';
import {
  NavigationCancel,
  NavigationEnd,
  NavigationError,
  NavigationStart,
  Router,
  RouterOutlet,
} from '@angular/router';
import { Sidebar } from './layout/sidebar/sidebar';
import { loadBoardsIfNeeded } from './store/boards/ensure-boards-loaded';
import { selectBoardsLoaded, selectBoardsLoading } from './store/boards/boards.selectors';

@Component({
  imports: [RouterOutlet, Sidebar],
  selector: 'app-root',
  styleUrl: './app.css',
  templateUrl: './app.html',
})
export class App {
  private readonly router = inject(Router);
  private readonly store = inject(Store);

  protected readonly sidebarHidden = signal(false);

  /** True while the router is resolving a navigation (guards may be waiting for data). */
  private readonly navigating = signal(false);
  private readonly boardsLoading = this.store.selectSignal(selectBoardsLoading);
  private readonly boardsLoaded = this.store.selectSignal(selectBoardsLoaded);

  /**
   * Route guards on /boards/:boardId wait for the first board load before the page can
   * render. A hosted API that is waking up can take up to a minute, so the shell shows a
   * loading message instead of an empty page while that first request is in flight.
   */
  protected readonly waitingForFirstLoad = computed(
    () => this.navigating() && this.boardsLoading() && !this.boardsLoaded(),
  );

  constructor() {
    loadBoardsIfNeeded(this.store);
    this.logNavigationEvents();
  }

  /**
   * Tracks whether a navigation is pending and logs the main router events so you can
   * follow each navigation in the browser console.
   */
  private logNavigationEvents(): void {
    this.router.events.pipe(takeUntilDestroyed()).subscribe((event) => {
      if (event instanceof NavigationStart) {
        this.navigating.set(true);
        console.log('[Router] Navigation started:', event.url);
      } else if (event instanceof NavigationEnd) {
        this.navigating.set(false);
        console.log('[Router] Navigation ended:', event.urlAfterRedirects);
      } else if (event instanceof NavigationCancel) {
        this.navigating.set(false);
        console.warn('[Router] Navigation cancelled:', event.url, '-', event.reason);
      } else if (event instanceof NavigationError) {
        this.navigating.set(false);
        console.error('[Router] Navigation error:', event.url, event.error);
      }
    });
  }
}
