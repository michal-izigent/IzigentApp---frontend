import React from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import UploadPage from "./pages/UploadPage.jsx";
import GuestFormPage from "./pages/GuestFormPage.jsx";
import PreviewPage from "./pages/PreviewPage.jsx";
import SuccessPage from "./pages/SuccessPage.jsx";

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<UploadPage />} />
        <Route path="/f/:slug" element={<GuestFormPage />} />
        <Route path="/f/:slug/preview" element={<PreviewPage />} />
        <Route path="/f/:slug/success" element={<SuccessPage />} />
      </Routes>
    </BrowserRouter>
  );
}
