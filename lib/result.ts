type Success<T> = {
  success: true;
  data: T;
};

type Failure<E> = {
  success: false;
  error: E;
};

export type Result<T, E = Error> = Success<T> | Failure<E>;

export function ok<T>(data: T): Success<T> {
  return { success: true, data };
}

export function fail<E>(error: E): Failure<E> {
  return { success: false, error };
}

export function isOk<T, E>(result: Result<T, E>): result is Success<T> {
  return result.success === true;
}

export function isFail<T, E>(result: Result<T, E>): result is Failure<E> {
  return result.success === false;
}

export async function fromPromise<T, E = Error>(
  promise: Promise<T>,
): Promise<Result<T, E>> {
  try {
    const data = await promise;
    return ok(data);
  } catch (error) {
    return fail(error as E);
  }
}

export function fromThrowable<T, E = Error>(
  fn: () => T,
): Result<T, E> {
  try {
    const data = fn();
    return ok(data);
  } catch (error) {
    return fail(error as E);
  }
}

