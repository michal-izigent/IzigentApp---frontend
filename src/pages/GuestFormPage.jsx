import React, { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { getPublicForm, submitForm } from "../api.js";
import Logo from "../components/Logo.jsx";
import DynamicForm from "../components/DynamicForm.jsx";

function normalizePublicForm(data) {
  const rawSchema = data.schema || data;

  if (Array.isArray(rawSchema.fields)) {
    const fieldsObj = {};
    rawSchema.fields.forEach((f, i) => {
      const key = f.id;
      fieldsObj[key] = {
        field_key: key,
        label: f.label,
        label_text: f.label,
        type: f.type || "text",
        required: f.required !== false,
        order: f.order ?? i,
        ...(f.options ? { options: f.options } : {}),
      };
    });
    return {
      form_id: data.form_id,
      form_name:    rawSchema.title || data.title || "טופס",
      form_name_en: rawSchema.title || data.title || "Form",
      direction: rawSchema.direction || "ltr",
      fields: fieldsObj,
    };
  }

  if (rawSchema.fields && typeof rawSchema.fields === "object") {
    return rawSchema;
  }

  return rawSchema;
}

export default function GuestFormPage() {
  const { slug }   = useParams();
  const navigate   = useNavigate();

  const [rawForm,         setRawForm]         = useState(null);
  const [normalizedForm,  setNormalizedForm]   = useState(null);
  const [loading,         setLoading]         = useState(true);
  const [error,           setError]           = useState("");

  useEffect(() => {
    getPublicForm(slug)
      .then((data) => {
        setRawForm(data);
        setNormalizedForm(normalizePublicForm(data));
        setLoading(false);
      })
      .catch((e) => {
        setError(e.message || "שגיאה בטעינת הטופס");
        setLoading(false);
      });
  }, [slug]);

  async function handleSubmit(values) {
    const result = await submitForm(slug, values);
    navigate(`/f/${slug}/preview`, {
      state: { submissionId: result.submission_id, previewUrl: result.preview_url ?? null, values, form: normalizedForm },
    });
  }

  const dir = normalizedForm?.direction || "rtl";

  /* ── Loading ── */
  if (loading) {
    return (
      <div className="page">
        <div className="card card-narrow">
          <div className="logo-bar">
            <Logo />
          </div>
          <div className="card-body" style={{ textAlign: "center", padding: "60px 32px" }}>
            <span className="status-badge">
              <span className="status-dot" />
              טוען טופס...
            </span>
          </div>
        </div>
      </div>
    );
  }

  /* ── Error ── */
  if (error) {
    return (
      <div className="page">
        <div className="card card-narrow">
          <div className="logo-bar"><Logo /></div>
          <div className="card-body" dir="rtl">
            <div className="error">{error}</div>
          </div>
        </div>
      </div>
    );
  }

  /* ── Form closed ── */
  if (rawForm?.status === "CLOSED") {
    return (
      <div className="page">
        <div className="card card-narrow">
          <div className="logo-bar"><Logo /></div>
          <div className="card-body" dir="rtl">
            <h2 style={{ marginBottom: 8 }}>הטופס סגור</h2>
            <p className="muted">הטופס הזה כבר אינו מקבל הגשות.</p>
          </div>
        </div>
      </div>
    );
  }

  const formName = normalizedForm?.form_name || normalizedForm?.form_name_en || "Form";

  return (
    <div className="page">
      <div className="card card-narrow">

        {/* ── Logo bar ── */}
        <div className="logo-bar">
          <Logo />
        </div>

        {/* ── Header ── */}
        <div className="card-body" dir={dir}>
          <h1 className="page-title">{formName}</h1>
          <p className="page-subtitle">
            {dir === "rtl" ? "אנא מלאו את כל השדות הנדרשים" : "Please fill all required fields"}
          </p>

          {/* ── Form fields (naked = no inner card wrapper) ── */}
          <DynamicForm
            form={normalizedForm}
            formId={rawForm?.form_id}
            onSubmit={handleSubmit}
            skipTypes={["signature"]}
            naked
            submitLabel={dir === "rtl" ? "המשך" : "Continue"}
          />
        </div>

      </div>
    </div>
  );
}
