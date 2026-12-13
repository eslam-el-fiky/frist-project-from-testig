# Frist Project From Testig

A REST API for user accounts and posts, built with Node.js, Express, MongoDB, and Mongoose. It includes JWT authentication, input validation, and image uploads.

## Requirements

- Node.js 20.19 or newer
- MongoDB running locally or a MongoDB Atlas connection string

## Setup

1. Install dependencies:
   ```bash
   npm ci
   ```
2. Copy `.env.example` to `.env`.
3. Set `MONGODB_URI` to your own database and replace `JWT_SECRET` with a long, random value. Never commit `.env`.
4. Start the API:
   ```bash
   npm run dev
   ```

The server listens on port `8080` by default. Set `PORT` to change it.

## API

All endpoints are prefixed by the route shown below. Protected endpoints require `Authorization: Bearer <token>`.

| Method | Path | Access | Purpose |
| --- | --- | --- | --- |
| `PUT` | `/auth/signup` | Public | Create an account with `name`, `email`, and `password` |
| `POST` | `/auth/login` | Public | Sign in with `email` and `password`; returns a JWT |
| `GET` | `/auth/status` | Authenticated | Read the signed-in user's status |
| `PATCH` | `/auth/status` | Authenticated | Update the user's `status` |
| `GET` | `/feed/posts?page=1` | Authenticated | List posts, two per page |
| `POST` | `/feed/post` | Authenticated | Create a post with `title`, `content`, and a required image field named `image` |
| `GET` | `/feed/post/:postId` | Authenticated | Read one post |
| `PUT` | `/feed/post/:postId` | Post owner | Update a post |
| `DELETE` | `/feed/post/:postId` | Post owner | Delete a post |

Send JSON for account and status requests. For post uploads, send `multipart/form-data`; accepted image types are PNG and JPEG.

## Tests

Run the unit tests with:

```bash
npm test
```

The tests use stubs and do not connect to a real database.

## Frontend

The React/Vite client is in `frontend/` and uses the API routes listed above.
Start the API in one terminal after completing the setup steps. In another:

```bash
cd frontend
npm ci
```

Copy `frontend/.env.example` to `frontend/.env.local` and set
`VITE_API_URL` to the API's base URL (for local development,
`http://localhost:8080`). Then start the frontend:

```bash
npm run dev
```

Create a production bundle with `npm run build`; preview it locally with
`npm run preview`. On Vercel, set the project root directory to `frontend`,
which uses `npm run build` and `dist` as its output directory. Set
`VITE_API_URL` to the publicly reachable API base URL when building. The API
must allow the deployed frontend's origin via CORS, and uploaded images must be
served by the API at `/images/`.

## Render API deployment

The root `render.yaml` describes the Express API only; deploy `frontend/` as a
separate Vercel project and set its `VITE_API_URL` to the Render API URL when
building. Render prompts for `MONGODB_URI` and `JWT_SECRET` because they are
declared as `sync: false` placeholders. The API health check is available at
`/health`. Uploaded files are stored on the API's local filesystem, so use
durable storage if uploads must survive service restarts or redeployments.

## Notes

Uploaded images are stored locally in `images/`, which is ignored by Git. Configure CORS, request limits, database access, and deployment secrets appropriately before using this API in production.
