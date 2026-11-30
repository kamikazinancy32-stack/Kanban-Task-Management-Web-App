import { EnvironmentProviders } from '@angular/core';
import { provideEffects } from '@ngrx/effects';
import { provideStore } from '@ngrx/store';
import { BoardsEffects } from './boards.effects';
import { boardsReducer } from './boards.reducer';
import { BOARDS_FEATURE_KEY } from './boards.state';

export function provideKanbanState(): EnvironmentProviders[] {
  return [
    provideStore(
      { [BOARDS_FEATURE_KEY]: boardsReducer },
      {
        runtimeChecks: {
          strictActionImmutability: true,
          strictStateImmutability: true,
        },
      },
    ),
    provideEffects([BoardsEffects]),
  ];
}
