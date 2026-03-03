import { NextResponse } from 'next/server';

type ErrorResponse = {
  error: string;
  message: string;
  statusCode: number;
};

export class APIError extends Error {
  constructor(
    public statusCode: number,
    public message: string,
    public error: string = 'APIError',
  ) {
    super(message);
    this.name = 'APIError';
  }

  badRequest(message?: string): NextResponse<ErrorResponse> {
    return NextResponse.json(
      {
        error: 'BadRequest',
        message: message || this.message,
        statusCode: 400,
      },
      { status: 400 },
    );
  }

  unauthorized(message?: string): NextResponse<ErrorResponse> {
    return NextResponse.json(
      {
        error: 'Unauthorized',
        message: message || this.message,
        statusCode: 401,
      },
      { status: 401 },
    );
  }

  forbidden(message?: string): NextResponse<ErrorResponse> {
    return NextResponse.json(
      {
        error: 'Forbidden',
        message: message || this.message,
        statusCode: 403,
      },
      { status: 403 },
    );
  }

  notFound(message?: string): NextResponse<ErrorResponse> {
    return NextResponse.json(
      {
        error: 'NotFound',
        message: message || this.message,
        statusCode: 404,
      },
      { status: 404 },
    );
  }

  conflict(message?: string): NextResponse<ErrorResponse> {
    return NextResponse.json(
      {
        error: 'Conflict',
        message: message || this.message,
        statusCode: 409,
      },
      { status: 409 },
    );
  }

  internalServerError(message?: string): NextResponse<ErrorResponse> {
    return NextResponse.json(
      {
        error: 'InternalServerError',
        message: message || this.message,
        statusCode: 500,
      },
      { status: 500 },
    );
  }

  toResponse(): NextResponse<ErrorResponse> {
    return NextResponse.json(
      {
        error: this.error,
        message: this.message,
        statusCode: this.statusCode,
      },
      { status: this.statusCode },
    );
  }

  static badRequest(message: string): NextResponse<ErrorResponse> {
    return new APIError(400, message, 'BadRequest').badRequest();
  }

  static unauthorized(message: string): NextResponse<ErrorResponse> {
    return new APIError(401, message, 'Unauthorized').unauthorized();
  }

  static forbidden(message: string): NextResponse<ErrorResponse> {
    return new APIError(403, message, 'Forbidden').forbidden();
  }

  static notFound(message: string): NextResponse<ErrorResponse> {
    return new APIError(404, message, 'NotFound').notFound();
  }

  static conflict(message: string): NextResponse<ErrorResponse> {
    return new APIError(409, message, 'Conflict').conflict();
  }

  static internalServerError(message: string): NextResponse<ErrorResponse> {
    return new APIError(500, message, 'InternalServerError').internalServerError();
  }
}

