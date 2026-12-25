import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import "./i18n";
import "./index.css";
import { ThemeProvider } from "./theme/ThemeProvider";
import { AppMotionConfig } from "./motion/MotionConfig";
import { SoundProvider } from "./sound/SoundProvider";

// Set RTL direction on document root
document.documentElement.dir = "rtl";
document.documentElement.lang = "fa";

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <ThemeProvider defaultTheme="system">
      <AppMotionConfig>
        <SoundProvider>
          <App />
        </SoundProvider>
      </AppMotionConfig>
    </ThemeProvider>
  </React.StrictMode>
);
