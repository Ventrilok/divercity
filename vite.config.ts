import type { Plugin } from "vite";
import { defineConfig } from "vitest/config";

// The fields read here: the Node types are not installed, so Vite's own request type lacks them.
type PageRequest = { url?: string; headers?: { accept?: string } };

// A page asked for at an address with no file extension is a screen of the site: it gets the page,
// which draws the screen, as public/.htaccess does on the host. A missing file still answers 404.
function servePageAtScreens(request: PageRequest, _response: unknown, next: () => void): void {
  const path = request.url?.split("?")[0] ?? "";
  const wantsPage = request.headers?.accept?.includes("text/html") ?? false;
  if (wantsPage && !/\.[^/]+$/.test(path)) request.url = "/index.html";
  next();
}

const screenAddresses: Plugin = {
  name: "screen-addresses",
  configureServer: (server) => {
    server.middlewares.use(servePageAtScreens);
  },
  configurePreviewServer: (server) => {
    server.middlewares.use(servePageAtScreens);
  },
};

export default defineConfig({
  plugins: [screenAddresses],
  // A missing file must answer 404, as on the static host, not the page.
  appType: "mpa",
  // Stylesheets are read as text by the tests that check the colour tokens.
  test: { include: ["src/**/*.test.ts"], css: { include: [/\.css/] } },
});
