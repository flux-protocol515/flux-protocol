import type { FastifyError, FastifyReply, FastifyRequest } from "fastify";
import { ERROR_CODES, type ApiErrorBody, type ErrorCode } from "@flux/domain";

export class AppError extends Error {
  constructor(
    readonly code: ErrorCode,
    message: string,
    readonly statusCode: number,
  ) {
    super(message);
    this.name = "AppError";
  }
}

function toErrorBody(code: ErrorCode, message: string, requestId: string): ApiErrorBody {
  return { error: { code, message, requestId } };
}

function classify(error: FastifyError | AppError): { code: ErrorCode; status: number; message: string } {
  if (error instanceof AppError)
    return { code: error.code, status: error.statusCode, message: error.message };
  if (error.validation) return { code: ERROR_CODES.VALIDATION_FAILED, status: 400, message: error.message };
  if (error.statusCode === 429)
    return { code: ERROR_CODES.RATE_LIMITED, status: 429, message: "Too many requests" };
  // Details of other errors are never sent to the client.
  return { code: ERROR_CODES.INTERNAL_ERROR, status: 500, message: "Internal server error" };
}

export function errorHandler(error: FastifyError | AppError, request: FastifyRequest, reply: FastifyReply) {
  const { code, status, message } = classify(error);
  if (status >= 500) request.log.error({ err: error }, "request failed");
  return reply.status(status).send(toErrorBody(code, message, request.id));
}

export function notFoundHandler(request: FastifyRequest, reply: FastifyReply) {
  return reply.status(404).send(toErrorBody(ERROR_CODES.NOT_FOUND, "Endpoint not found", request.id));
}
