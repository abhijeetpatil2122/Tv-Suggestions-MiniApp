import React from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import "./styles.css";

const telegram = window.Telegram?.WebApp as any;
if (telegram) {
  telegram.ready();
  telegram.expand();
  telegram.setHeaderColor?.("#111114");
  telegram.setBackgroundColor?.("#111114");
  telegram.setBottomBarColor?.("#111114");
  telegram.requestSafeArea?.();
  telegram.requestContentSafeArea?.();

  // Fullscreen is supported by Bot API 8.0+. Older clients remain expanded.
  if (telegram.requestFullscreen && !telegram.isFullscreen) {
    try {
      telegram.requestFullscreen();
    } catch {
      telegram.expand();
    }
  }
}

createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
