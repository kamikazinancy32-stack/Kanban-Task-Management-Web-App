import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';
import { PriorityFilter } from './models';

/**
 * Holds the user's saved settings in memory, so the Settings page and the
 * board page share the same value. Settings reset when the page is reloaded.
 */
@Injectable({ providedIn: 'root' })
export class SettingsService {
  private readonly defaultPrioritySubject = new BehaviorSubject<PriorityFilter>('all');

  /** Shared settings stream for pages that need to react when the preference changes. */
  readonly defaultPriority$ = this.defaultPrioritySubject.asObservable();

  getDefaultPriority(): PriorityFilter {
    return this.defaultPrioritySubject.value;
  }

  setDefaultPriority(priority: PriorityFilter): void {
    this.defaultPrioritySubject.next(priority);
  }
}
