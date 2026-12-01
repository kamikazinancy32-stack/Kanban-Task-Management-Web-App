import {
  ApplicationConfig,
  inject,
  isDevMode,
  provideBrowserGlobalErrorListeners,
} from '@angular/core';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { provideStoreDevtools } from '@ngrx/store-devtools';
import {
  provideRouter,
  RedirectCommand,
  Router,
  withNavigationErrorHandler,
} from '@angular/router';
import { routes } from './app.routes';
import { apiMetadataInterceptor } from './data/api-metadata.interceptor';
import { provideKanbanState } from './store/boards/boards.providers';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideHttpClient(withInterceptors([apiMetadataInterceptor])),
    ...provideKanbanState(),
    ...(isDevMode() ? [provideStoreDevtools({ maxAge: 25 })] : []),
    provideRouter(
      routes,
      // If a navigation fails (for example, a lazy-loaded file cannot be downloaded),
      // send the user to the not-found page instead of leaving the app stuck.
      withNavigationErrorHandler((navigationError) => {
        console.error(
          '[Router] Navigation failed, redirecting to /not-found:',
          navigationError.error,
        );
        const router = inject(Router);
        return new RedirectCommand(router.parseUrl('/not-found'));
      }),
    ),
  ],
};
