import { TestBed } from '@angular/core/testing';
import { INITIAL_OPTIONS } from '@ngrx/store-devtools';
import { appConfig } from './app.config';
import * as actions from './store/boards/boards.actions';

describe('appConfig', () => {
  it('registers Redux DevTools with the agreed options (logOnly outside development)', () => {
    TestBed.configureTestingModule({ providers: appConfig.providers });

    // Tests run in development mode, so the full (not logOnly) feature set is expected.
    expect(TestBed.inject(INITIAL_OPTIONS)).toMatchObject({
      maxAge: 25,
      logOnly: false,
      autoPause: true,
      trace: false,
      traceLimit: 75,
      connectInZone: true,
    });
  });
});

describe('board/task action types', () => {
  const types = Object.values(actions).map((creator) => creator.type);

  it('are unique and follow "[Source] Event"', () => {
    expect(new Set(types).size).toBe(types.length);
    for (const type of types) {
      expect(type).toMatch(/^\[(Boards|Tasks|Boards API|Tasks API|Board Page)\] [A-Z][\w ]+$/);
    }
  });

  it('name the API as the source of every success and failure result', () => {
    for (const type of types.filter((t) => / (Success|Failure)$/.test(t))) {
      expect(type).toMatch(/^\[(Boards|Tasks) API\]/);
    }
  });
});
