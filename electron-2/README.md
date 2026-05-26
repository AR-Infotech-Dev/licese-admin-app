# Sathi Connect Admin Electron 2

This Electron shell does not use local SQLite. It loads the frontend and sends every request to the configured backend API.

Data flow:

```text
Electron app -> Backend API -> AWS MySQL/RDS
```

Create `electron-2/.env`:

```env
API_BASE_URL=https://your-backend-domain.com/api
```

For local testing:

```env
API_BASE_URL=http://localhost:4000/api
```

Run:

```powershell
npm install
npm run dev
```

Build installer:

```powershell
npm run dist
```
