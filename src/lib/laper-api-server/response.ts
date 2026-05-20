import { NextResponse } from "next/server";

export type ApiEnvelope<T> = {
  code: number;
  message?: string;
  data: T;
};

export function apiOk<T>(data: T, status = 200) {
  return NextResponse.json(
    { code: 200, message: "ok", data } satisfies ApiEnvelope<T>,
    { status },
  );
}

export function apiFail(message: string, httpStatus: number, code = httpStatus) {
  return NextResponse.json(
    { code, message, data: null } satisfies ApiEnvelope<null>,
    { status: httpStatus },
  );
}

export function apiUnauthorized(message = "Not signed in") {
  return apiFail(message, 401, 10003);
}
