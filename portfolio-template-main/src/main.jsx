import { StrictMode } from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import "./index.css";
import App from "./App.jsx";
import { startAnalytics, trackLink } from "./lib/analytics";
import { getRoute } from "./lib/route";

startAnalytics();

const container = document.getElementById("root");
const route = getRoute(window.location.pathname);

const app = (
  <StrictMode>
    <App route={route} />
  </StrictMode>
);

// The production HTML is pre-rendered; the dev server starts empty.
if (container.hasChildNodes()) hydrateRoot(container, app);
else createRoot(container).render(app);

// Section ids changed in the 2026 redesign; keep old shared links (#work-experience …) working.
const LEGACY_ANCHORS = { "#hero": "#top", "#skills": "#about", "#work-experience": "#experience" };
const legacyTarget = LEGACY_ANCHORS[window.location.hash];
if (legacyTarget) {
  history.replaceState(null, "", legacyTarget);
  requestAnimationFrame(() => document.querySelector(legacyTarget)?.scrollIntoView());
}

// Delegated link-click analytics
document.addEventListener(
  "click",
  (event) => {
    const anchor = event.target.closest?.("a");
    const href = anchor?.getAttribute("href");
    if (!href) return;

    const label = (anchor.getAttribute("aria-label") || anchor.textContent || "").trim();
    const isInternal = new URL(anchor.href).origin === window.location.origin;
    trackLink(href, label, isInternal ? "internal" : "outbound");
  },
  { capture: true },
);
