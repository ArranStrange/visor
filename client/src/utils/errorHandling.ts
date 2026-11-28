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
 * True when the request never got an answer out of the server — offline,
 * DNS failure, host unreachable, or the server fell over before it could
 * produce a GraphQL response.
 *
 * A GraphQL error is the opposite case: the server answered and said no,
 * and its message is the one worth showing. This distinction is what
 * lets a write that failed for want of signal say so, instead of
 * surfacing "Failed to fetch" as if the user had done something wrong.
 */
export const isUnreachableError = (error: unknown): boolean =>
  error instanceof ApolloError &&
  error.graphQLErrors.length === 0 &&
  Boolean(error.networkError);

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
