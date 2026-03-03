import { PostgrestError } from '@supabase/supabase-js';
import { APIError } from './api-error';

export function handleSupabaseError(error: PostgrestError | Error | null | undefined): never {
  if (!error) {
    throw new APIError(500, 'Unknown error occurred', 'InternalServerError');
  }

  if (error instanceof APIError) {
    throw error;
  }

  if ('code' in error) {
    const postgresError = error as PostgrestError;
    
    switch (postgresError.code) {
      case 'PGRST116':
        throw new APIError(404, 'Resource not found', 'NotFound');
      case '23505':
        throw new APIError(409, 'Resource already exists', 'Conflict');
      case '23503':
        throw new APIError(400, 'Foreign key constraint violation', 'BadRequest');
      case '23514':
        throw new APIError(400, 'Check constraint violation', 'BadRequest');
      default:
        throw new APIError(400, postgresError.message || 'Database error', 'BadRequest');
    }
  }

  if (error instanceof Error) {
    throw new APIError(400, error.message, 'BadRequest');
  }

  throw new APIError(500, 'Unknown error occurred', 'InternalServerError');
}

export function checkSupabaseError<T>(
  data: T | null,
  error: PostgrestError | null,
): T {
  if (error) {
    handleSupabaseError(error);
  }
  
  if (data === null) {
    throw new APIError(404, 'Resource not found', 'NotFound');
  }
  
  return data;
}

