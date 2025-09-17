# Full-Stack Dashboard Project

A complete authentication and user management system built with React, Firebase Auth, Node.js, Express, and MongoDB.

## Features

- **Authentication**: Email/Password, Google, and Apple Sign-In via Firebase
- **Profile Management**: Complete user profiles stored in MongoDB
- **Responsive UI**: Professional, interactive interface
- **Security**: Firebase ID token verification via JWKS (no Admin SDK)
- **User Flow**: New users complete profile setup, existing users access dashboard

## Quick Start

### Prerequisites
- Node.js (v16+)
- MongoDB Atlas account (connection string provided)
- Firebase project with Auth enabled

### Backend Setup
```powershell
cd backend
npm install
# Copy .env.example to .env and configure
npm run dev
```

### Frontend Setup
```powershell
cd frontend
npm install
npm run dev
```

The frontend will be available at http://localhost:5174 and backend at http://localhost:4000.

## Architecture

- **Frontend**: React + Vite + Firebase Auth + Axios
- **Backend**: Node.js + Express + MongoDB + JWKS verification
- **Database**: MongoDB Atlas for user profiles
- **Auth**: Firebase for authentication only

## Security Features

- Firebase ID token verification using JWKS public keys
- No Firebase Admin SDK private keys required
- JWT verification with proper issuer/audience checks
- User data isolation (users can only access their own profiles)

## API Endpoints

- `POST /users` - Create user profile
- `GET /users/:uid` - Get user profile
- `PUT /users/:uid` - Update user profile

All endpoints require Firebase ID token in Authorization header.
