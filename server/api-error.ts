const STATUS_BY_CODE = {
  invalid_request: 400,
  not_available: 403,
  server_error: 500,
  ai_unavailable: 503,
};

/** An error the browser may know about. It carries a code, never details. */
export class ApiError extends Error {
  readonly status: number;

  constructor(readonly code: keyof typeof STATUS_BY_CODE) {
    super(code);
    this.status = STATUS_BY_CODE[code];
  }
}
