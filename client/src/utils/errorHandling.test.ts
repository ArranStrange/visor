import { ApolloError } from "@apollo/client";
import { describe, expect, it } from "vitest";
import { getErrorMessage, isUnreachableError } from "./errorHandling";

describe("getErrorMessage", () => {
  it("prefers the first GraphQL message from an ApolloError", () => {
    const error = new ApolloError({
      graphQLErrors: [
        { message: "GraphQL failed" },
        { message: "Another GraphQL failure" },
      ],
      networkError: new Error("Network failed"),
      errorMessage: "Apollo failed",
    });

    expect(getErrorMessage(error)).toBe("GraphQL failed");
  });

  it("uses the network message when an ApolloError has no GraphQL errors", () => {
    const error = new ApolloError({
      networkError: new Error("Network failed"),
      errorMessage: "Apollo failed",
    });

    expect(getErrorMessage(error)).toBe("Network failed");
  });

  it("uses the ApolloError message when no nested message is available", () => {
    const error = new ApolloError({ errorMessage: "Apollo failed" });

    expect(getErrorMessage(error)).toBe("Apollo failed");
  });

  it("returns the message from a plain Error", () => {
    expect(getErrorMessage(new Error("Plain failure"))).toBe("Plain failure");
  });

  it("returns a string throw", () => {
    expect(getErrorMessage("String failure")).toBe("String failure");
  });

  it("uses the default fallback for unsupported values", () => {
    expect(getErrorMessage({ message: "Do not expose this object" })).toBe(
      "Something went wrong"
    );
  });

  it("uses a custom fallback for unsupported values", () => {
    expect(getErrorMessage(null, "Upload failed")).toBe("Upload failed");
  });
});

describe("isUnreachableError", () => {
  it("is true when the request never got an answer out of the server", () => {
    const error = new ApolloError({
      networkError: new Error("Failed to fetch"),
    });

    expect(isUnreachableError(error)).toBe(true);
  });

  it("is false when the server answered and rejected the request", () => {
    // The server's own message is the useful one here; calling this
    // offline would blame the network for a refusal.
    const error = new ApolloError({
      graphQLErrors: [{ message: "Not authorised" }],
      networkError: new Error("Response not successful"),
    });

    expect(isUnreachableError(error)).toBe(false);
  });

  it("is false for a plain Error", () => {
    expect(isUnreachableError(new Error("Failed to fetch"))).toBe(false);
  });
});

describe("isUnreachableError and HTTP failures", () => {
  // Apollo files HTTP failures under networkError with no graphQLErrors, which
  // is the same shape as a genuine connection failure. Telling someone to go
  // and find signal when the server returned 500 sends them outside to stare
  // at bars they already have.
  const withNetworkError = (networkError: Error) =>
    new ApolloError({ networkError });

  it("is true for a connection that never reached the server", () => {
    expect(isUnreachableError(withNetworkError(new TypeError("Failed to fetch")))).toBe(
      true
    );
  });

  it("is false for an HTTP 500 — the server answered, badly", () => {
    const serverError = Object.assign(new Error("Response not successful"), {
      name: "ServerError",
      statusCode: 500,
    });

    expect(isUnreachableError(withNetworkError(serverError))).toBe(false);
  });

  it("is false for an HTTP 401", () => {
    const serverError = Object.assign(new Error("Unauthorized"), {
      name: "ServerError",
      statusCode: 401,
    });

    expect(isUnreachableError(withNetworkError(serverError))).toBe(false);
  });

  it("is false for a response the client could not parse", () => {
    const parseError = Object.assign(new Error("Unexpected token <"), {
      name: "ServerParseError",
    });

    expect(isUnreachableError(withNetworkError(parseError))).toBe(false);
  });

  it("is false when the server answered with a GraphQL error", () => {
    const error = new ApolloError({
      graphQLErrors: [{ message: "Not authorized" } as never],
      networkError: new TypeError("Failed to fetch"),
    });

    expect(isUnreachableError(error)).toBe(false);
  });

  it("is false for anything that is not an ApolloError", () => {
    expect(isUnreachableError(new Error("Failed to fetch"))).toBe(false);
    expect(isUnreachableError(null)).toBe(false);
    expect(isUnreachableError(undefined)).toBe(false);
  });
});
