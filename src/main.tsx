import React from "react";
import ReactDOM from "react-dom/client";
import { injectBasicCatalogStyles } from "@a2ui/web_core/catalogs/basic/v1";
import App from "./App";
import "./styles.css";

injectBasicCatalogStyles();

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
