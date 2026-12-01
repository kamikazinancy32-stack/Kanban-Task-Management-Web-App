import { HttpInterceptorFn } from '@angular/common/http';

export const apiMetadataInterceptor: HttpInterceptorFn = (request, next) =>
  next(
    request.clone({
      setHeaders: { 'X-Client-Application': 'kanban-task-management' },
    }),
  );
