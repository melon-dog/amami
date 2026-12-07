import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { type PropsWithChildren, useState } from "react";

export const ReactQueryProvider = ({ children }: PropsWithChildren) => {
  // The app mounts the provider once, so this cache lives for the whole session.
  // Tests get an isolated cache per render instead of sharing a module-level one.
  const [queryClient] = useState(() => new QueryClient());

  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
};
