const API_BASE = "";

// Step 1: Create file record, get presigned S3 upload URL
export async function createFile(filename, contentType, sizeBytes) {
  const res = await fetch(`${API_BASE}/v1/file`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ filename, content_type: contentType, size_bytes: sizeBytes }),
  });
  if (!res.ok) throw new Error(`Create file failed: ${res.status}`);
  return res.json();
}

// Step 2: Upload file directly to S3 using presigned URL
export async function uploadToS3(presignedUrl, file, contentType) {
  const res = await fetch(presignedUrl, {
    method: "PUT",
    headers: { "Content-Type": contentType },
    body: file,
  });
  if (!res.ok) throw new Error(`S3 upload failed: ${res.status}`);
}

// Step 3: Poll file status until FORM_READY or FAILED
export async function pollFile(fileId, { interval = 2000, maxAttempts = 60 } = {}) {
  for (let i = 0; i < maxAttempts; i++) {
    const res = await fetch(`${API_BASE}/v1/file/${fileId}`);
    if (!res.ok) throw new Error(`Poll failed: ${res.status}`);
    const data = await res.json();

    if (data.status === "FORM_READY") return data;
    if (data.status === "FAILED") throw new Error("File processing failed");

    await new Promise((r) => setTimeout(r, interval));
  }
  throw new Error("Polling timed out");
}

// Get form schema (internal)
export async function getForm(formId) {
  const res = await fetch(`${API_BASE}/v1/forms/${formId}`);
  if (!res.ok) throw new Error(`Get form failed: ${res.status}`);
  return res.json();
}

// Get form by source file
export async function getFormByFile(fileId) {
  const res = await fetch(`${API_BASE}/v1/forms/by-file/${fileId}`);
  if (!res.ok) throw new Error(`Get form by file failed: ${res.status}`);
  return res.json();
}

// Get public form (guest access)
export async function getPublicForm(publicSlug) {
  const res = await fetch(`${API_BASE}/v1/public/forms/${publicSlug}`);
  if (!res.ok) throw new Error(`Get public form failed: ${res.status}`);
  return res.json();
}

// Submit form (guest submission)
export async function submitForm(publicSlug, values) {
  const res = await fetch(`${API_BASE}/v1/public/forms/${publicSlug}/submissions`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ values }),
  });
  if (!res.ok) throw new Error(`Submit failed: ${res.status}`);
  return res.json();
}

// Get guest URL for sharing
export async function getGuestUrl(formId) {
  const res = await fetch(`${API_BASE}/v1/forms/${formId}/guest-url`);
  if (!res.ok) throw new Error(`Get guest URL failed: ${res.status}`);
  return res.json();
}

// List submissions (internal)
export async function listSubmissions(formId) {
  const res = await fetch(`${API_BASE}/v1/forms/${formId}/submissions`);
  if (!res.ok) throw new Error(`List submissions failed: ${res.status}`);
  return res.json();
}

// Submit signature (guest - final step)
// Backend needs: POST /v1/public/forms/{slug}/submissions/{id}/signature
// Body: { signature: "data:image/png;base64,..." }
export async function submitSignature(publicSlug, submissionId, signatureDataUrl) {
  const res = await fetch(
    `${API_BASE}/v1/public/forms/${publicSlug}/submissions/${submissionId}/signature`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ signature: signatureDataUrl }),
    }
  );
  if (!res.ok) throw new Error(`Signature submit failed: ${res.status}`);
  return res.json();
}

// Get presigned URL for the filled PDF preview
// Backend needs: GET /v1/public/forms/{slug}/submissions/{id}/preview
// Returns: { preview_url: "https://s3-presigned-url..." }
export async function getSubmissionPreview(publicSlug, submissionId) {
  const res = await fetch(
    `${API_BASE}/v1/public/forms/${publicSlug}/submissions/${submissionId}/preview`
  );
  if (!res.ok) throw new Error(`Get preview failed: ${res.status}`);
  return res.json();
}
