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

## Notes

Uploaded images are stored locally in `images/`, which is ignored by Git. Configure CORS, request limits, database access, and deployment secrets appropriately before using this API in production.
