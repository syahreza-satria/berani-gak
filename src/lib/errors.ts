import { ZodError, type z } from "zod";

export type AppErrorCode =
  | "VALIDATION"
  | "NOT_FOUND"
  | "INVALID_STATE"
  | "NO_CONTENT"
  | "NOT_ENOUGH_PLAYERS"
  | "BUILT_IN"
  | "CATEGORY_IN_USE";

export class AppError extends Error {
  constructor(
    readonly code: AppErrorCode,
    message: string,
  ) {
    super(message);
    this.name = "AppError";
  }
}

export function isAppError(error: unknown, code?: AppErrorCode): error is AppError {
  return error instanceof AppError && (code === undefined || error.code === code);
}

/** Zod parse that fails with a readable AppError instead of a ZodError. */
export function validate<S extends z.ZodType>(schema: S, value: unknown): z.output<S> {
  const result = schema.safeParse(value);
  if (result.success) return result.data;
  throw new AppError("VALIDATION", result.error.issues[0]?.message ?? "Isian tidak valid.");
}

export function errorMessage(error: unknown): string {
  if (error instanceof ZodError) return error.issues[0]?.message ?? "Isian tidak valid.";
  if (error instanceof Error) return error.message;
  return "Terjadi kesalahan.";
}
