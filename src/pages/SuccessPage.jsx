import React from "react";
import { useLocation } from "react-router-dom";
import Logo from "../components/Logo.jsx";

export default function SuccessPage() {
  const { state } = useLocation();
  const dir = state?.dir || "rtl";

  const isRtl = dir === "rtl";

  return (
    <div className="page">
      <div className="card card-narrow">

        {/* ── Logo bar ── */}
        <div className="logo-bar"><Logo /></div>

        <div className="card-body" dir={dir} style={{ textAlign: "center", padding: "48px 32px 52px" }}>

          {/* Green circle checkmark */}
          <div className="success-circle">
            <span className="success-check">✓</span>
          </div>

          <h1 className="page-title" style={{ fontSize: 24 }}>
            {isRtl ? "תודה על מילוי הטופס!" : "Form successfully filled!"}
          </h1>
          <p className="page-subtitle" style={{ marginBottom: 0 }}>
            {isRtl ? "הטופס התקבל בהצלחה" : "Your submission has been received"}
          </p>

        </div>
      </div>
    </div>
  );
}
