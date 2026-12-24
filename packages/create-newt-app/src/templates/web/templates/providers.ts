import type { Selection } from "../../types";
export default {
  when: (s: Selection) => !s.shadcn,
  filename: "apps/web/app/providers.tsx",
  template: `<% if (frontend === 'next') { -%>
'use client';

<% } -%>
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useState } from 'react';

export default function Providers({ children }: { children: React.ReactNode }) {
  const [client] = useState(() => new QueryClient());
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}`,
};
