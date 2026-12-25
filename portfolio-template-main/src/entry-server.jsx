import { StrictMode } from "react";
import { renderToString } from "react-dom/server";
import App from "./App.jsx";
import { getRoute } from "./lib/route";

/** Renders one page to static HTML at build time (see scripts/build.mjs). */
export const render = (pathname = "/") =>
  renderToString(
    <StrictMode>
      <App route={getRoute(pathname)} />
    </StrictMode>,
  );
