// Wraps every API route: gives it an ID, checks the input, and replies in one shape.

import { ApiError } from "@/server/api-error";
import type { z } from "zod";

type RouteSettings<Input, Output> = {
  /** Reads the request as JSON, unless a route takes something else, such as a recording. */
  readInput?: (request: Request, parameters: Record<string, string>) => Promise<unknown>;
  schema: z.ZodType<Input>;
  work: (input: Input) => Promise<Output>;
};

export function createApiRoute<Input, Output>(settings: RouteSettings<Input, Output>) {
  const readInput = settings.readInput ?? ((request: Request) => request.json());

  return async function handleRequest(
    request: Request,
    context?: { params: Promise<Record<string, string>> },
  ) {
    const requestId = crypto.randomUUID();
    const startedAt = Date.now();
    const { pathname } = new URL(request.url);
    const log = (result: string) =>
      console.info(`${requestId} ${pathname} ${Date.now() - startedAt}ms ${result}`);

    try {
      const input = settings.schema.safeParse(
        await readInput(request, (await context?.params) ?? {}).catch(() => null),
      );

      if (!input.success) {
        throw new ApiError("invalid_request");
      }

      const data = await settings.work(input.data);
      log("ok");

      return Response.json({ data });
    } catch (error) {
      const apiError = error instanceof ApiError ? error : new ApiError("server_error");
      log(apiError.code);

      if (!(error instanceof ApiError)) {
        console.error(`${requestId} ${describeError(error)}`);
      }

      return Response.json(
        { error: { code: apiError.code, requestId } },
        { status: apiError.status },
      );
    }
  };
}

/** Gives the kind and place of an error. Its message is left out, as it could repeat a question. */
function describeError(error: unknown) {
  if (!(error instanceof Error)) {
    return "unknown error";
  }

  if (error.message.startsWith("Missing setting:")) {
    return error.message;
  }

  const places = (error.stack ?? "").split("\n").filter((line) => line.startsWith("    at "));
  return [error.name, ...places.slice(0, 5)].join("\n");
}
