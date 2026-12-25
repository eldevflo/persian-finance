import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import "./i18n";

// Set RTL direction on document root
document.documentElement.dir = "rtl";
document.documentElement.lang = "fa";

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
