# Izigent — Frontend

React frontend for the Izigent form-generation platform.

---

## What this does

- Allows users to upload a file and wait while the AI generates a form from it
- Presents the generated form to guests via a shareable link
- Lets guests fill and sign the form
- Shows a rendered preview of the filled form

---

## Stack

- React + Vite
- React Router
- Fetch API (calls the backend)

---

## Local Development

```bash
npm install
npm run dev
```

App runs at: http://localhost:5173

The backend API must be running at `http://localhost:8000`.
See the [backend repo](https://github.com/your-org/izigent-api) for setup.

---

## Environment

Create a `.env` file if you need to override the API base URL:

```env
VITE_API_BASE_URL=http://localhost:8000
```

By default the app calls `http://localhost:8000`.

---

## Build for Production

```bash
npm run build
```

Output goes to `dist/` — deploy to any static hosting (Vercel, S3, Netlify, etc.).
