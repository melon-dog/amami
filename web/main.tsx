import "@fontsource-variable/inter";
import "../src/index.css";

import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Navigate, Route, Routes } from "react-router";

import { LandingView } from "../src/views/landing/LandingView";
import { PrivacyView } from "../src/views/legal/PrivacyView";
import { TermsView } from "../src/views/legal/TermsView";
import { CsvSpecsView } from "../src/views/specs/CsvSpecsView";
import { CSV_SPECS_PATH } from "../src/views/specs/constants";

const root = createRoot(document.getElementById("root") as HTMLElement);

root.render(
  <StrictMode>
    <BrowserRouter>
      <Routes>
        <Route element={<LandingView />} path="/" />
        <Route element={<TermsView />} path="/tos" />
        <Route element={<PrivacyView />} path="/privacypolicy" />
        <Route element={<CsvSpecsView />} path={CSV_SPECS_PATH} />
        <Route element={<Navigate replace to="/" />} path="*" />
      </Routes>
    </BrowserRouter>
  </StrictMode>
);
