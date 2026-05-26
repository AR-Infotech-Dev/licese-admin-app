# AR Infotech License Admin Backend

Node.js + Express + MySQL backend for the License Admin application.

## Setup

1. Install dependencies:

```bash
cd backend
npm install
```

2. Create MySQL database and tables:

```bash
mysql -u root -p < schema.sql
```

3. Create `.env`:

```bash
cp .env.example .env
```

Update MySQL, private key, and SMTP values.

4. Start backend:

```bash
npm run dev
```

Production:

```bash
npm start
```

## API

- `GET /health`
- `GET /api/dashboard`
- `GET /api/partners`
- `POST /api/partners`
- `GET /api/customers`
- `POST /api/customers`
- `DELETE /api/customers/:id`
- `GET /api/activation-requests`
- `POST /api/activation-requests/parse`
- `GET /api/licenses`
- `POST /api/licenses/generate`
- `POST /api/licenses`
- `PUT /api/licenses/:id`

## Notes

- License signing runs only on the backend.
- `PRIVATE_KEY_PATH` should point to the RSA private key.
- SMTP credentials are used to email generated `.lic` files to customers.
- For hosted frontend, set `VITE_API_BASE_URL` in the React app to this backend URL, for example `https://sathi.connect.flowups.in/admin-api/api`.
