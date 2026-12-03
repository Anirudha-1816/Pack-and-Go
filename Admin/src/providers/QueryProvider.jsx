import { QueryClient } from "@tanstack/react-query";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5 * 60 * 1000, // 5 minutes   //How long data is considered fresh
      gcTime: 10 * 60 * 1000,  // 10 minutes   // How long inactive cached data is retained
      refetchOnWindowFocus: false,             // 	Avoid refetching when switching back to browser
      retry: 1,                               // Retry failed API requests once
    },
  },
});

export default queryClient;