
import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";

import App from "./App";
import { CampusCashProvider } from "./CampusCashContext";

import "./Style.css";

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <BrowserRouter>
      <CampusCashProvider>
        <App />
      </CampusCashProvider>
    </BrowserRouter>
  </React.StrictMode>
);
