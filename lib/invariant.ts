import { APIError } from './api-error';

export function invariant(
  condition: unknown,
  message: string,
): asserts condition {
  if (!condition) {
    throw new APIError(400, message, 'BadRequest');
  }
}

export function invariantNotFound(
  condition: unknown,
  message: string,
): asserts condition {
  if (!condition) {
    throw new APIError(404, message, 'NotFound');
  }
}

export function invariantUnauthorized(
  condition: unknown,
  message: string,
): asserts condition {
  if (!condition) {
    throw new APIError(401, message, 'Unauthorized');
  }
}

export function invariantForbidden(
  condition: unknown,
  message: string,
): asserts condition {
  if (!condition) {
    throw new APIError(403, message, 'Forbidden');
  }
}

