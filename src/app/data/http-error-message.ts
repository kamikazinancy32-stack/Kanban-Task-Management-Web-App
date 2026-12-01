import { HttpErrorResponse } from '@angular/common/http';

export function getHttpErrorMessage(error: unknown): string {
  if (!(error instanceof HttpErrorResponse)) {
    return error instanceof Error ? error.message : 'The request could not be completed.';
  }

  if (error.status === 0) {
    return 'The API could not be reached. Check that the local API server is running.';
  }

  if (error.status === 404) {
    return 'The requested board or task could not be found.';
  }

  if (error.status >= 500) {
    return 'The API encountered a problem. Please try again.';
  }

  return 'The request was not accepted. Check the submitted information and try again.';
}
