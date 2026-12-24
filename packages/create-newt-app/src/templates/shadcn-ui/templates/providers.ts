// next-themes inlines a script that only matters for SSR. React logs an error when
// a client render meets an executable one, so vite marks it as inert data.
export default {
  filename: "apps/web/app/providers.tsx",
  template: `<% if (frontend === 'next') { -%>
'use client';

<% } -%>
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ThemeProvider } from 'next-themes';
import { useState } from 'react';

export default function Providers({ children }: { children: React.ReactNode }) {
  const [client] = useState(() => new QueryClient());
  return (
    <QueryClientProvider client={client}>
<% if (frontend === 'vite') { -%>
      <ThemeProvider
        attribute="class"
        defaultTheme="dark"
        disableTransitionOnChange
        scriptProps={{ type: 'application/json' }}
      >
<% } else { -%>
      <ThemeProvider attribute="class" defaultTheme="dark" disableTransitionOnChange>
<% } -%>
        {children}
      </ThemeProvider>
    </QueryClientProvider>
  );
}`,
};
