import React from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import "./styles.css";

const telegram = window.Telegram?.WebApp;
if (telegram) {
  telegram.ready();
  telegram.expand();
  telegram.setHeaderColor?.("#111114");
  telegram.setBackgroundColor?.("#111114");
  telegram.setBottomBarColor?.("#111114");
  telegram.requestSafeArea?.();
  telegram.requestContentSafeArea?.();

  // Fullscreen is supported by Bot API 8.0+. Older clients remain in expanded mode.
  if (telegram.requestFullscreen && !telegram.isFullscreen) {
    try {
      const result = telegram.requestFullscreen();
      if (result && typeof (result as Promise<void>).catch === "function") {
        (result as Promise<void>).catch(() => telegram.expand());
      }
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
