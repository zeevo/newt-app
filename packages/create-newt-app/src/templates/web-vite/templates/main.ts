export default {
  filename: "apps/web/src/main.tsx",
  template: `import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { createBrowserRouter } from 'react-router';
import { RouterProvider } from 'react-router/dom';
<% if (shadcn) { -%>
import { Toaster } from '@<%= projectName %>/ui/sonner';
<% } -%>
import Providers from '@/providers';
import Home from '@/routes/home';
import '@<%= projectName %>/ui/globals.css';
import './fonts.css';

const router = createBrowserRouter([{ path: '/', element: <Home /> }]);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Providers>
      <RouterProvider router={router} />
<% if (shadcn) { -%>
      <Toaster />
<% } -%>
    </Providers>
  </StrictMode>,
);
`,
};
