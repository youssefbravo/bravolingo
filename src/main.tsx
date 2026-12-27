import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { registerSW } from "virtual:pwa-register";
import "@fontsource-variable/figtree";
import "./styles/app.css";
import App from "./ui/App";
import { Oops } from "./ui/Oops";

registerSW({ immediate: true });

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <Oops>
      <App />
    </Oops>
  </StrictMode>
);
