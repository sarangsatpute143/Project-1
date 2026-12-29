import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App";
import { registerServiceWorker } from "./utils/serviceWorker";

registerServiceWorker({
  onUpdateAvailable: (registration) => {
    window.dispatchEvent(
      new CustomEvent("mh:sw-update", { detail: registration }),
    );
  },
});

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
