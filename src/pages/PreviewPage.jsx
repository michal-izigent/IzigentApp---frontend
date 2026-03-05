import React, { useState } from "react";
import { useParams, useLocation, useNavigate, Link } from "react-router-dom";
import Logo from "../components/Logo.jsx";
import SignaturePad from "../components/SignaturePad.jsx";
import { submitSignature } from "../api.js";

export default function PreviewPage() {
  const { slug }    = useParams();
  const { state }   = useLocation();
  const navigate    = useNavigate();

  const { submissionId, previewUrl, values = {}, form } = state || {};

  const [signature,  setSignature]  = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error,      setError]      = useState("");

  /* Guard: user opened this URL directly without submitting a form */
  if (!submissionId) {
    return (
      <div className="page">
        <div className="card card-narrow">
          <div className="logo-bar"><Logo /></div>
          <div className="card-body" dir="rtl">
            <p>לא נמצאה הגשה. <Link to={`/f/${slug}`}>חזרה לטופס</Link></p>
          </div>
        </div>
      </div>
    );
  }

  /* Build summary rows (skip signature fields) */
  const fields = form?.fields || {};
  const summaryFields = Object.values(fields)
    .sort((a, b) => (a.order ?? 999) - (b.order ?? 999))
    .filter((f) => f.type !== "signature");

  function displayValue(f) {
    const val = values[f.field_key];
    if (val === undefined || val === null || val === "") return "-";
    if (f.type === "single_select" && f.options) return f.options[val]?.label || val;
    return String(val);
  }

  async function handleSign(e) {
    e.preventDefault();
    if (!signature) { setError("נא לחתום לפני השליחה"); return; }
    setSubmitting(true);
    setError("");
    try {
      await submitSignature(slug, submissionId, signature);
      navigate(`/f/${slug}/success`, { state: { submissionId, dir } });
    } catch (err) {
      setError(err.message || "שגיאה בשליחה");
    } finally {
      setSubmitting(false);
    }
  }

  const dir = form?.direction || "rtl";

  return (
    <div className="page">
      <div className="card card-narrow">

        {/* ── Logo bar ── */}
        <div className="logo-bar"><Logo /></div>

        <div className="card-body" dir={dir}>

          {/* ── Step 1: Review ── */}
          <h1 className="page-title">
            {dir === "rtl" ? "אנא קראו בעיון" : "Please read carefully"}
          </h1>
          <p className="page-subtitle">
            {dir === "rtl"
              ? "לפני החתימה, בדקו שכל הפרטים נכונים"
              : "Before signing, make sure all details are correct"}
          </p>

          {previewUrl ? (
            <img
              src={previewUrl}
              alt="form preview"
              style={{ width: "100%", borderRadius: 8, marginBottom: 8, display: "block" }}
            />
          ) : (
            <div className="preview-pdf-placeholder">
              📄{" "}
              {dir === "rtl"
                ? "תצוגה מקדימה של הטופס המלא תופיע כאן"
                : "Full form preview will appear here"}
            </div>
          )}

          {/* ── Summary table ── */}
          <table className="summary-table">
            <tbody>
              {summaryFields.map((f) => (
                <tr key={f.field_key}>
                  <th>{f.label_text || f.label}</th>
                  <td>{displayValue(f)}</td>
                </tr>
              ))}
            </tbody>
          </table>

          {/* ── Step 2: Signature ── */}
          <div style={{ marginTop: 28, paddingTop: 24, borderTop: "1px solid var(--border)" }}>
            <h1 className="page-title">
              {dir === "rtl" ? "אנא חתמו בתיבה למטה" : "Please sign in the box below"}
            </h1>
            <p className="page-subtitle">
              {dir === "rtl"
                ? "ודאו שהחתימה דומה לזו שבתעודת הזהות שלכם"
                : "Make sure the signature looks like the one in your Id"}
            </p>

            <form onSubmit={handleSign}>
              <SignaturePad value={signature} onChange={setSignature} height={200} />

              {error && (
                <div className="error" style={{ marginTop: 8 }}>{error}</div>
              )}

              <div className="actions">
                <button
                  className="btn full"
                  type="submit"
                  disabled={submitting || !signature}
                >
                  {submitting
                    ? (dir === "rtl" ? "שולח..." : "Signing...")
                    : (dir === "rtl" ? "חתמו ושלחו" : "Sign")}
                </button>
              </div>
            </form>
          </div>

        </div>
      </div>
    </div>
  );
}
