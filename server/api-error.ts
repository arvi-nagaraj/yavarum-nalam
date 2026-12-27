const STATUS_BY_CODE = {
  invalid_request: 400,
  invalid_date: 400,
  photo_needed: 400,
  not_signed_in: 401,
  not_allowed: 403,
  no_family: 403,
  paper_not_found: 404,
  person_not_found: 404,
  already_saved: 409,
  nothing_heard: 422,
  limit_reached: 429,
  server_error: 500,
  ai_unavailable: 503,
};

export type ApiErrorCode = keyof typeof STATUS_BY_CODE;

/** An error the browser may know about. It carries a code, never details. */
export class ApiError extends Error {
  readonly status: number;

  constructor(readonly code: ApiErrorCode) {
    super(code);
    this.status = STATUS_BY_CODE[code];
  }
}

export function isApiErrorCode(code: string): code is ApiErrorCode {
  return Object.hasOwn(STATUS_BY_CODE, code);
}
