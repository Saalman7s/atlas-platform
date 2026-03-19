# API Routes

Base path: `app/api/`

## Planned Endpoints

| Method | Path                  | Description         |
|--------|-----------------------|---------------------|
| POST   | /api/auth/[...nextauth] | Auth.js handler   |
| GET    | /api/credits          | List credits        |
| POST   | /api/credits          | Create credit       |
| PUT    | /api/credits/:id      | Update credit       |
| DELETE | /api/credits/:id      | Delete credit       |
| GET    | /api/users            | List users (admin)  |
| GET    | /api/health           | Health check        |

## Auth

All protected routes require `Authorization: Bearer <token>` or valid session cookie.
