import { QueryClient } from "@tanstack/react-query";

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      // Retrying can't fix a request the server rejected.
      retry: (count, error) => count < 2 && !(error.status >= 400 && error.status < 500),
    },
  },
});

export const ME_KEY = ["me"];
