import type { Response } from 'express';

export interface ApiResponse<T = any> {
  statusCode: number;
  message: string;
  data: T;
}

export const ok = <T = Record<string, unknown>>(
  res: Response,
  message = 'Success',
  data: T = {} as T,
  statusCode = 200
) => {
  const payload: ApiResponse<T> = { statusCode, message, data };
  return res.status(statusCode).json(payload);
};

export const fail = <T = Record<string, unknown>>(
  res: Response,
  message = 'Internal Server Error',
  statusCode = 500,
  data: T = {} as T
) => {
  const payload: ApiResponse<T> = { statusCode, message, data };
  return res.status(statusCode).json(payload);
};

// Grouped helper to standardize usage across the codebase
export const statusResponse = {
  ok,
  fail,
};
