export default {
  filename: "apps/web/index.html",
  template: `<!doctype html>
<html lang="en"<% if (shadcn) { %> class="dark"<% } %>>
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title><%= projectName %></title>
    <meta name="description" content="Vite + Nest = Newt" />
    <link rel="icon" href="/favicon.ico" sizes="any" />
    <link rel="icon" href="/icon0.svg" type="image/svg+xml" />
    <link rel="icon" href="/icon1.png" type="image/png" />
    <link rel="apple-touch-icon" href="/apple-icon.png" />
    <link rel="manifest" href="/manifest.json" />
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
`,
};
