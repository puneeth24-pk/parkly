# PARKLY — Smart Highway Mobility & Parking Platform

Full-stack highway mobility, multi-vehicle parking marketplace, and fleet infrastructure platform built with **React 19**, **Vite**, **Tailwind CSS**, **Express**, and **MongoDB** (with automatic Demo Mode fallback when `MONGODB_URI` is not configured).

## Local Development

**Prerequisites:** Node.js `>= 20` and npm

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy the environment template and configure keys as needed:
   ```bash
   cp .env.example .env
   ```
3. Start the development server (Express API + Vite middleware):
   ```bash
   npm run dev
   ```
   Open `http://localhost:3000`.

## Production Build & Run

```bash
npm run lint    # TypeScript check
npm run build   # Builds frontend to dist/ and bundles backend to server.js
npm start       # Runs production server (node server.js --prod)
```

Health check endpoint: `GET /api/health`

## Environment Variables

See [`.env.example`](.env.example) for the full list.

| Variable | Scope | Description |
| --- | --- | --- |
| `PORT` | Runtime | HTTP port (default `3000`). |
| `NODE_ENV` | Runtime | Set to `production` in production deployments. |
| `MONGODB_URI` | Runtime (secret) | MongoDB Atlas connection string. Omit for Demo Mode fallback. |
| `MONGODB_DB_NAME` | Runtime | Database name (default `parkly`). |
| `ADMIN_PASSCODE` | Runtime (secret) | Optional backend admin passcode. |
| `GEMINI_API_KEY` | Runtime (secret) | Optional Gemini API key. |
| `APP_URL` | Runtime | Public URL of the deployed app. |
| `VITE_GOOGLE_MAPS_API_KEY` | **Build-time** | Google Maps JavaScript / Routes / Places API key. |
| `VITE_FIREBASE_*` | **Build-time** | Optional Firebase client configuration. |

> **Important:** `VITE_*` variables are embedded into the frontend bundle during `npm run build`. Configure them in your host's build environment (or Docker `--build-arg`). Never commit `.env` files.

## Deployment Options

### 1. Render (Blueprint)
This repo includes [`render.yaml`](render.yaml). Connect your Git repository in Render and choose **Blueprint**, then fill in the secret environment variables (`MONGODB_URI`, `VITE_GOOGLE_MAPS_API_KEY`, etc.).

### 2. Railway / Cloud Run / Fly.io (Docker)
Build and run the included multi-stage [`Dockerfile`](Dockerfile):

```bash
docker build \
  --build-arg VITE_GOOGLE_MAPS_API_KEY="YOUR_MAPS_KEY" \
  -t parkly .

docker run -p 3000:3000 \
  -e MONGODB_URI="YOUR_MONGODB_URI" \
  -e MONGODB_DB_NAME="parkly" \
  parkly
```

### 3. Vercel (Static Frontend + Demo Mode)
This repo includes [`vercel.json`](vercel.json). Import the repo into Vercel and set `VITE_GOOGLE_MAPS_API_KEY` (and optional `VITE_FIREBASE_*`) under **Environment Variables**.

### 4. AWS Amplify (Static Frontend + Demo Mode)
This repo includes [`amplify.yml`](amplify.yml). Connect the repo in AWS Amplify Hosting, add `VITE_GOOGLE_MAPS_API_KEY` under **Environment Variables**, and deploy.

### 5. Node.js Host
- **Build command:** `npm ci && npm run build`
- **Start command:** `npm start`
- **Health check:** `/api/health`
