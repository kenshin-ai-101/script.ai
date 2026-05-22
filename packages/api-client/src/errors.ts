export class LaperApiError extends Error {
  readonly status: number;
  readonly code: number;
  readonly payload: unknown;

  constructor(message: string, status: number, code: number, payload: unknown = null) {
    super(message);
    this.name = "LaperApiError";
    this.status = status;
    this.code = code;
    this.payload = payload;
  }

  get isUnauthorized() {
    return this.status === 401 || this.code === 10003;
  }

  get isProjectLimitReached() {
    return this.code === 10101;
  }
}
