export default {
  filename: "packages/ui/package.json",
  template: `{
  "name": "@<%= projectName %>/ui",
  "version": "0.0.0",
  "private": true,
  "type": "module",
  "exports": {
    "./globals.css": "./src/styles/globals.css",
<% if (frontend === 'next') { -%>
    "./postcss.config": "./postcss.config.mjs",
<% } -%>
    "./lib/highlighter": "./src/lib/highlighter.tsx",
    "./lib/*": "./src/lib/*.ts",
    "./components/*": "./src/components/*.tsx",
    "./hooks/*": "./src/hooks/*.ts",
    "./*": "./src/components/*.tsx"
  },
  "scripts": {
    "typecheck": "tsc --noEmit"
  },
  "dependencies": {
    "@base-ui/react": "<%= versions["@base-ui/react"] %>",
    "@shadcn/react": "<%= versions["@shadcn/react"] %>",
    "shadcn": "<%= versions.shadcn %>",
    "class-variance-authority": "<%= versions["class-variance-authority"] %>",
    "cmdk": "<%= versions.cmdk %>",
    "cn": "<%= versions.cn %>",
    "date-fns": "<%= versions["date-fns"] %>",
    "embla-carousel-react": "<%= versions["embla-carousel-react"] %>",
    "input-otp": "<%= versions["input-otp"] %>",
    "lucide-react": "<%= versions["lucide-react"] %>",
    "next-themes": "<%= versions["next-themes"] %>",
    "react-day-picker": "<%= versions["react-day-picker"] %>",
    "react-resizable-panels": "<%= versions["react-resizable-panels"] %>",
    "recharts": "<%= versions.recharts %>",
    "shiki": "<%= versions.shiki %>",
    "sonner": "<%= versions.sonner %>",
    "tw-animate-css": "<%= versions["tw-animate-css"] %>"
  },
  "peerDependencies": {
<% if (frontend === 'next') { -%>
    "next": ">=15.0.0",
<% } -%>
    "react": ">=19.0.0",
    "react-dom": ">=19.0.0"<% if (frontend === 'vite') { %>,
    "react-router": ">=8.0.0"<% } %>
  },
  "devDependencies": {
    "@<%= projectName %>/typescript-config": "workspace:*",
<% if (frontend === 'next') { -%>
    "@tailwindcss/postcss": "<%= versions["@tailwindcss/postcss"] %>",
<% } -%>
    "@types/node": "<%= versions["@types/node"] %>",
    "@types/react": "<%= versions["@types/react"] %>",
    "@types/react-dom": "<%= versions["@types/react-dom"] %>",
    "tailwindcss": "<%= versions.tailwindcss %>",
    "typescript": "<%= versions.typescript %>"
  }
}`,
};
