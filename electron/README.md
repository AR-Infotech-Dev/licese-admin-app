# AR Infotech License Admin Electron

Desktop shell for the License Admin frontend.

## Setup

```bash
cd electron
npm install
copy .env.example .env
```

Copy RSA keys into:

```text
electron/keys/private.pem
electron/keys/public.pem
```

## Dev

```bash
npm run dev
```

## Build Installer

```bash
npm run dist
```

This runs the frontend build first, then creates the Windows setup EXE.
