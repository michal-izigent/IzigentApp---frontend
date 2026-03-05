import React, { useMemo, useState } from "react";
import SignaturePad from "./SignaturePad.jsx";
import { getGuestUrl, submitForm } from "../api.js";

function evaluateCondition(condition, values) {
  if (!condition) return true;
  const logic = (condition.logic || "AND").toUpperCase();
  const rules  = condition.required_when || [];
  const results = rules.map((r) => values[r.field] === r.value);
  return logic === "OR" ? results.some(Boolean) : results.every(Boolean);
}

/**
 * Props:
 *   form          – rich form object (fields as keyed object)
 *   formId        – internal form id (used only by internal submit path)
 *   onSubmit      – optional async (values) => void  (replaces internal submit)
 *   skipTypes     – field types to hide, e.g. ["signature"]
 *   naked         – if true, renders without the outer card wrapper
 *   submitLabel   – override the submit button text
 */
export default function DynamicForm({
  form,
  formId,
  onSubmit: externalOnSubmit,
  skipTypes   = [],
  naked       = false,
  submitLabel,
}) {
  const fields   = useMemo(() => form?.fields   || {}, [form?.fields]);
  const sections = useMemo(() => form?.sections  || {}, [form?.sections]);

  const orderedFields = useMemo(
    () => Object.values(fields).slice().sort((a, b) => (a.order ?? 999) - (b.order ?? 999)),
    [fields]
  );

  const [values,      setValues]      = useState({});
  const [errors,      setErrors]      = useState({});
  const [submitting,  setSubmitting]  = useState(false);
  const [submitted,   setSubmitted]   = useState(false);
  const [submitError, setSubmitError] = useState("");

  function setField(key, val) {
    setValues((v) => ({ ...v, [key]: val }));
    setErrors((e) => ({ ...e, [key]: "" }));
  }

  function isVisible(field) {
    if (!field.conditional) return true;
    return evaluateCondition(field.conditional, values);
  }

  function isRequiredNow(field) {
    if (field.required) return true;
    const v = form?.validation?.[field.field_key];
    if (v?.type === "conditional_required") {
      const cond = form?.conditionals?.[v.condition];
      if (!cond) return false;
      const logic   = (cond.logic || "AND").toUpperCase();
      const results = (cond.triggers || []).map((t) => values[t.field] === t.value);
      return logic === "OR" ? results.some(Boolean) : results.every(Boolean);
    }
    return false;
  }

  function validateAll() {
    const newErrors = {};
    for (const f of orderedFields) {
      if (!isVisible(f) || skipTypes.includes(f.type)) continue;
      if (isRequiredNow(f)) {
        const val   = values[f.field_key];
        const empty =
          val === undefined || val === null || val === "" ||
          (Array.isArray(val) && val.length === 0) ||
          (f.type === "checkbox" && val !== true);
        if (empty) {
          newErrors[f.field_key] =
            form?.validation?.[f.field_key]?.message || "שדה חובה";
        }
      }
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!validateAll()) return;

    setSubmitting(true);
    setSubmitError("");
    try {
      if (externalOnSubmit) {
        await externalOnSubmit(values);
      } else {
        const { guest_url } = await getGuestUrl(formId);
        const slug = guest_url.split("/").pop();
        await submitForm(slug, values);
        setSubmitted(true);
      }
    } catch (err) {
      setSubmitError(err.message || "שגיאה בשליחה");
    } finally {
      setSubmitting(false);
    }
  }

  /* ─── Field renderer ─── */
  function renderField(f) {
    const key     = f.field_key;
    if (!isVisible(f))          return null;
    if (skipTypes.includes(f.type)) return null;

    const required = isRequiredNow(f);
    const err      = errors[key];

    /* single_select → pill radios */
    if (f.type === "single_select") {
      const opts = Object.values(f.options || {});
      return (
        <div key={key} className="field">
          <div className="labelRow">
            <span className="labelText">{f.label_text || f.label}</span>
            {required && <span className="req">*</span>}
          </div>
          <div className="inline">
            {opts.map((o) => (
              <label key={o.value} className="chip">
                <input
                  type="radio"
                  name={key}
                  value={o.value}
                  checked={values[key] === o.value}
                  onChange={() => setField(key, o.value)}
                />
                {o.label}
              </label>
            ))}
          </div>
          {err && <div className="error">{err}</div>}
        </div>
      );
    }

    /* signature */
    if (f.type === "signature") {
      return (
        <div key={key} className="field">
          <div className="labelRow">
            <span className="labelText">{f.label_text || f.label}</span>
            {required && <span className="req">*</span>}
          </div>
          <SignaturePad value={values[key] || ""} onChange={(v) => setField(key, v)} />
          {err && <div className="error">{err}</div>}
        </div>
      );
    }

    /* multi_select → pill checkboxes */
    if (f.type === "multi_select") {
      const opts = Object.values(f.options || {});
      const selected = values[key] || [];
      function toggleOpt(val) {
        const next = selected.includes(val)
          ? selected.filter((v) => v !== val)
          : [...selected, val];
        setField(key, next);
      }
      return (
        <div key={key} className="field">
          <div className="labelRow">
            <span className="labelText">{f.label_text || f.label}</span>
            {required && <span className="req">*</span>}
          </div>
          <div className="inline">
            {opts.map((o) => (
              <label key={o.value} className="chip">
                <input
                  type="checkbox"
                  value={o.value}
                  checked={selected.includes(o.value)}
                  onChange={() => toggleOpt(o.value)}
                />
                {o.label}
              </label>
            ))}
          </div>
          {err && <div className="error">{err}</div>}
        </div>
      );
    }

    /* checkbox — single boolean toggle */
    if (f.type === "checkbox") {
      return (
        <div key={key} className="field">
          <label className="checkbox-row">
            <input
              type="checkbox"
              checked={!!values[key]}
              onChange={(e) => setField(key, e.target.checked)}
            />
            <span className="labelText">{f.label_text || f.label}</span>
            {required && <span className="req">*</span>}
          </label>
          {err && <div className="error">{err}</div>}
        </div>
      );
    }

    /* textarea — multi-line text */
    if (f.type === "textarea") {
      return (
        <div key={key} className="field">
          <div className="labelRow">
            <span className="labelText">{f.label_text || f.label}</span>
            {required && <span className="req">*</span>}
          </div>
          {f.instruction_text && (
            <div className="instruction">{f.instruction_text}</div>
          )}
          <textarea
            rows={4}
            value={values[key] || ""}
            onChange={(e) => setField(key, e.target.value)}
            placeholder={f.label || ""}
          />
          {err && <div className="error">{err}</div>}
        </div>
      );
    }

    /* date */
    if (f.type === "date") {
      return (
        <div key={key} className="field">
          <div className="labelRow">
            <span className="labelText">{f.label_text || f.label}</span>
            {required && <span className="req">*</span>}
          </div>
          <input
            type="date"
            value={values[key] || ""}
            onChange={(e) => setField(key, e.target.value)}
          />
          {err && <div className="error">{err}</div>}
        </div>
      );
    }

    /* text / email / number / phone / url — default */
    const inputType =
      f.type === "email"  ? "email"  :
      f.type === "number" ? "number" :
      f.type === "phone"  ? "tel"    :
      f.type === "url"    ? "url"    : "text";

    return (
      <div key={key} className="field">
        <div className="labelRow">
          <span className="labelText">{f.label_text || f.label}</span>
          {required && <span className="req">*</span>}
        </div>
        {f.instruction_text && (
          <div className="instruction">{f.instruction_text}</div>
        )}
        <input
          type={inputType}
          value={values[key] || ""}
          onChange={(e) => setField(key, e.target.value)}
          placeholder={f.label || ""}
        />
        {err && <div className="error">{err}</div>}
      </div>
    );
  }

  /* ─── Section-aware field list ─── */
  function renderFields() {
    if (Object.keys(sections).length > 0) {
      return Object.entries(sections).map(([sKey, s]) => {
        // Section-level conditional
        if (s.conditional) {
          const cond = form?.conditionals?.[s.conditional];
          if (cond) {
            const logic   = (cond.logic || "AND").toUpperCase();
            const results = (cond.triggers || []).map((t) => values[t.field] === t.value);
            if (!(logic === "OR" ? results.some(Boolean) : results.every(Boolean))) {
              return null;
            }
          }
        }
        const sectionFields = (s.fields || []).map((k) => fields[k]).filter(Boolean);
        return (
          <div key={sKey} className="section">
            <h3>{s.title}</h3>
            {sectionFields.map(renderField)}
          </div>
        );
      });
    }
    return orderedFields.map(renderField);
  }

  /* ─── Submit button label ─── */
  const btnLabel = submitting
    ? "שולח..."
    : submitted
    ? "נשלח ✓"
    : submitLabel || "שמירה / שליחה";

  /* ─── Render ─── */
  const formInner = (
    <>
      {renderFields()}

      {submitError && (
        <div className="error" style={{ marginTop: 12 }}>{submitError}</div>
      )}
      {submitted && !externalOnSubmit && (
        <div style={{ color: "var(--success)", marginTop: 12, fontWeight: 600 }}>
          הטופס נשלח בהצלחה!
        </div>
      )}

      <div className="actions">
        <button
          className="btn full"
          type="submit"
          disabled={submitting || submitted}
        >
          {btnLabel}
        </button>
      </div>
    </>
  );

  if (naked) {
    return <form onSubmit={handleSubmit}>{formInner}</form>;
  }

  return (
    <form className="card" style={{ padding: 24 }} onSubmit={handleSubmit}>
      <h2 style={{ marginBottom: 20 }}>
        {form?.form_name || form?.form_name_en || "Form"}
      </h2>
      {formInner}
    </form>
  );
}
