import React, { useMemo, useState } from "react";
import { createFile, uploadToS3, pollFile, getGuestUrl } from "../api.js";
import Logo from "../components/Logo.jsx";

const I18N = {
  he: {
    dragOrClick: "לחצו לבחירת קובץ",
    supported:   "PDF, DOCX, PNG, JPG",
    upload:      "יצירת טופס",
    uploading:   "...מעלה לשרת",
    processing:  "...מעבד את הקובץ",
    pickFileError: "נא לבחור קובץ",
    formReady:   "!הטופס מוכן",
    shareLink:   ":שלחו את הקישור הבא למי שצריך למלא",
    copy:        "העתק",
    copied:      "✓ הועתק",
    anotherUpload: "העלאה נוספת",
    shareVia:    ": שיתוף דרך",
    emailSubject: "טופס למילוי",
    emailBody:   ": לחצו על הקישור למילוי הטופס",
  },
  en: {
    dragOrClick: "Click to choose a file",
    supported:   "PDF, DOCX, PNG, JPG",
    upload:      "Generate Form",
    uploading:   "Uploading...",
    processing:  "Processing file...",
    pickFileError: "Please choose a file",
    formReady:   "Form is ready!",
    shareLink:   "Share this link with people who need to fill the form:",
    copy:        "Copy",
    copied:      "Copied ✓",
    anotherUpload: "Upload another",
    shareVia:    "Share via:",
    emailSubject: "Form to fill",
    emailBody:   "Click the link to fill the form:",
  },
};

function formatSize(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

export default function UploadPage() {
  const [lang, setLang] = useState("he");
  const t   = I18N[lang];

  const [file,     setFile]     = useState(null);
  const [err,      setErr]      = useState("");
  const [status,   setStatus]   = useState("idle"); // idle | uploading | processing | done
  const [guestUrl, setGuestUrl] = useState("");
  const [copied,   setCopied]   = useState(false);

  const inputId = useMemo(() => `fu-${Math.random().toString(16).slice(2)}`, []);
  const loading = status === "uploading" || status === "processing";

  async function onUpload() {
    setErr("");
    if (!file) return setErr(t.pickFileError);
    try {
      setStatus("uploading");
      const { file_id, upload } = await createFile(
        file.name,
        file.type || "application/octet-stream",
        file.size
      );
      await uploadToS3(upload.url, file, upload.headers["Content-Type"]);

      setStatus("processing");
      const poll = await pollFile(file_id);

      const { guest_url } = await getGuestUrl(poll.form_id);
      setGuestUrl(guest_url);
      setStatus("done");
    } catch (e) {
      setErr(e.message || "Error");
      setStatus("idle");
    }
  }

  async function copyUrl() {
    try {
      await navigator.clipboard.writeText(guestUrl);
    } catch {
      const el = document.createElement("input");
      el.value = guestUrl;
      document.body.appendChild(el);
      el.select();
      document.execCommand("copy");
      document.body.removeChild(el);
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  }

  function reset() {
    setFile(null); setErr(""); setStatus("idle");
    setGuestUrl(""); setCopied(false);
  }

  function statusLabel() {
    if (status === "uploading")  return t.uploading;
    if (status === "processing") return t.processing;
    return t.upload;
  }

  return (
    <div className="page">
      <div className="card card-wide">

        {/* ── Dark header with logo + language switcher ── */}
        <div className="logo-bar dark">
          <Logo dark />
          <div className="lang-switcher">
            <button
              className={`lang-btn${lang === "he" ? " active" : ""}`}
              onClick={() => setLang("he")}
            >
              עברית
            </button>
            <button
              className={`lang-btn${lang === "en" ? " active" : ""}`}
              onClick={() => setLang("en")}
            >
              English
            </button>
          </div>
        </div>

        <div className="card-body">
          {status === "done" ? (
            /* ── Success: form ready ── */
            <>
              <div style={{ textAlign: "center", marginBottom: 8 }}>
                <div className="success-circle" style={{ marginBottom: 16 }}>
                  <span className="success-check">✓</span>
                </div>
                <h1 className="page-title">{t.formReady}</h1>
                <p className="page-subtitle" style={{ marginBottom: 20 }}>
                  {t.shareLink}
                </p>
              </div>

              <div className="guest-url-box">
                <input
                  type="text"
                  readOnly
                  value={guestUrl}
                  onClick={(e) => e.target.select()}
                />
                <button
                  className={`copy-btn${copied ? " copied" : ""}`}
                  onClick={copyUrl}
                >
                  {copied ? t.copied : t.copy}
                </button>
              </div>

              {/* ── Share buttons ── */}
              <p style={{ fontSize: 13, color: "var(--muted)", textAlign: "center", marginBottom: 6 }}>
                {t.shareVia}
              </p>
              <div className="share-row">
                <a
                  className="share-btn"
                  style={{ background: "#25D366" }}
                  href={`https://wa.me/?text=${encodeURIComponent(guestUrl)}`}
                  target="_blank" rel="noopener noreferrer"
                >
                  {/* WhatsApp */}
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347z"/>
                    <path d="M12 0C5.373 0 0 5.373 0 12c0 2.123.554 4.118 1.528 5.851L0 24l6.335-1.652A11.954 11.954 0 0012 24c6.627 0 12-5.373 12-12S18.627 0 12 0zm0 21.818a9.818 9.818 0 01-5.006-1.371l-.36-.214-3.727.977.993-3.638-.233-.374A9.818 9.818 0 1112 21.818z"/>
                  </svg>
                  WhatsApp
                </a>

                <a
                  className="share-btn"
                  style={{ background: "#0088cc" }}
                  href={`https://t.me/share/url?url=${encodeURIComponent(guestUrl)}`}
                  target="_blank" rel="noopener noreferrer"
                >
                  {/* Telegram */}
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M12 0C5.373 0 0 5.373 0 12s5.373 12 12 12 12-5.373 12-12S18.627 0 12 0zm5.894 8.221l-1.97 9.28c-.145.658-.537.818-1.084.508l-3-2.21-1.447 1.394c-.16.16-.295.295-.605.295l.213-3.053 5.56-5.023c.242-.213-.054-.333-.373-.12L7.88 13.67l-2.96-.924c-.643-.204-.657-.643.136-.953l11.57-4.461c.537-.194 1.006.131.838.889z"/>
                  </svg>
                  Telegram
                </a>

                <a
                  className="share-btn"
                  style={{ background: "#1877f2" }}
                  href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(guestUrl)}`}
                  target="_blank" rel="noopener noreferrer"
                >
                  {/* Facebook */}
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M24 12.073C24 5.405 18.627 0 12 0S0 5.405 0 12.073C0 18.1 4.388 23.094 10.125 24v-8.437H7.078v-3.49h3.047V9.41c0-3.025 1.792-4.697 4.533-4.697 1.312 0 2.686.236 2.686.236v2.97h-1.513c-1.491 0-1.956.93-1.956 1.886v2.267h3.328l-.532 3.49h-2.796V24C19.612 23.094 24 18.1 24 12.073z"/>
                  </svg>
                  Facebook
                </a>

                <a
                  className="share-btn"
                  style={{ background: "#555e6e" }}
                  href={`mailto:?subject=${encodeURIComponent(t.emailSubject)}&body=${encodeURIComponent(t.emailBody + "\n" + guestUrl)}`}
                >
                  {/* Email */}
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="2" y="4" width="20" height="16" rx="2"/>
                    <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/>
                  </svg>
                  Email
                </a>
              </div>

              <div className="actions">
                <button className="btn secondary full" onClick={reset}>
                  {t.anotherUpload}
                </button>
              </div>
            </>
          ) : (
            /* ── Upload form ── */
            <>
              {/* Drop area / file picker */}
              <label htmlFor={inputId} className="upload-drop-area">
                {file ? (
                  <>
                    <div className="upload-icon">📄</div>
                    <div className="upload-text">{file.name}</div>
                    <div className="upload-sub">{formatSize(file.size)} — Click to change</div>
                  </>
                ) : (
                  <>
                    <div className="upload-icon">☁️</div>
                    <div className="upload-text">{t.dragOrClick}</div>
                    <div className="upload-sub">{t.supported}</div>
                  </>
                )}
              </label>
              <input
                id={inputId}
                type="file"
                hidden
                accept=".pdf,.doc,.docx,image/*"
                onChange={(e) => { setFile(e.target.files?.[0] ?? null); setErr(""); }}
              />

              {err && <div className="error" style={{ marginBottom: 12 }}>{err}</div>}

              {loading ? (
                <div style={{ textAlign: "center", padding: "8px 0" }}>
                  <span className="status-badge">
                    <span className="status-dot" />
                    {statusLabel()}
                  </span>
                </div>
              ) : (
                <div className="actions" style={{ marginTop: 0 }}>
                  <button
                    className="btn full"
                    onClick={onUpload}
                    disabled={!file}
                  >
                    {t.upload}
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
