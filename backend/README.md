# Dashboard Backend

Express backend that verifies Firebase ID tokens using Google's JWKS and stores user profiles in MongoDB.

Setup:

1. Copy .env.example to .env and fill in values.
2. npm install
3. npm run dev

Endpoints:
- POST /users
- GET /users/:uid
- PUT /users/:uid

Auth:
- Authorization: Bearer <Firebase ID token>
