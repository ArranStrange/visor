import { ApolloError } from "@apollo/client";

const DEFAULT_ERROR_MESSAGE = "Something went wrong";

export const getErrorMessage = (
  error: unknown,
  fallback = DEFAULT_ERROR_MESSAGE
): string => {
  if (error instanceof ApolloError) {
    return (
      error.graphQLErrors[0]?.message ||
      error.networkError?.message ||
      error.message ||
      fallback
    );
  }

  if (error instanceof Error) {
    return error.message || fallback;
  }

  if (typeof error === "string") {
    return error || fallback;
  }

  return fallback;
};

/**
 * True only when the request never reached the server at all — offline, DNS
 * failure, host unreachable, connection refused.
 *
 * Everything else is deliberately excluded. A GraphQL error means the server
 * answered and said no, and its message is the one worth showing. An HTTP
 * failure means it answered too, just badly. Both are the server's problem,
 * not the signal's.
 *
 * The distinction earns its keep in one place: a write that failed for want of
 * signal can say so honestly, instead of surfacing "Failed to fetch" as though
 * the user had done something wrong — or, worse, telling someone to go and
 * find reception when their phone is already on wifi.
 */
export const isUnreachableError = (error: unknown): boolean => {
  if (!(error instanceof ApolloError)) return false;
  if (error.graphQLErrors.length > 0) return false;

  const { networkError } = error;
  if (!networkError) return false;

  // Apollo files HTTP failures under networkError too: a 500, a 502 from a
  // sleeping host, a 401, and responses it couldn't parse all arrive here with
  // no graphQLErrors. Those requests DID reach the server, so telling the user
  // to wait for signal would be the exact lie this predicate exists to avoid —
  // they would sit in a field watching bars they already have.
  if ("statusCode" in networkError) return false;
  if (networkError.name === "ServerParseError") return false;

  return true;
};

const isExtensionError = (message: string): boolean => {
  return (
    message.includes("message channel closed") ||
    message.includes("listener indicated an asynchronous response")
  );
};

export const setupErrorHandling = (): void => {
  window.addEventListener("unhandledrejection", (event) => {
    if (
      event.reason &&
      typeof event.reason === "string" &&
      isExtensionError(event.reason)
    ) {
      event.preventDefault();
      return;
    }
    console.warn("Unhandled promise rejection:", event.reason);
  });

  window.addEventListener("error", (event) => {
    if (event.message && isExtensionError(event.message)) {
      event.preventDefault();
    }
  });
};
