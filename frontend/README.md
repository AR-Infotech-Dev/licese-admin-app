# AR Infotech License Admin Frontend

Standalone React frontend for the License Admin web/admin panel.

## Setup

```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```

## Environment

```env
VITE_API_BASE_URL=http://localhost:4000/api
```

For hosted deployment, point it to the hosted backend:

```env
VITE_API_BASE_URL=https://sathi.connect.flowups.in/admin-api/api
```

## Build

```bash
npm run build
```

The static files will be generated in:

```text
frontend/dist
```
