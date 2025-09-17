# Posts Backend - Environment Setup

## Required Environment Variables

Create a `.env` file in the backend directory with these variables:

```env
# Database
MONGO_URI=mongodb://localhost:27017/dashboard
# or your MongoDB Atlas connection string
# MONGO_URI=mongodb+srv://user:password@cluster.mongodb.net/dashboard

# Server
PORT=4000
FRONTEND_ORIGIN=http://localhost:5173

# Authentication (for Firebase JWT verification)
FIREBASE_PROJECT_ID=your-firebase-project-id

# Cloudinary Upload Service
CLOUDINARY_CLOUD_NAME=your-cloud-name
CLOUDINARY_API_KEY=513552244259666
CLOUDINARY_API_SECRET=W_hxnHUxAiJpthF9d-vMCQHeDow
```

## Quick Setup Commands (PowerShell)

1. **Install dependencies:**
   ```powershell
   cd c:\Users\Tech\Desktop\dashboard\backend
   npm install
   ```

2. **Set environment variables (temporary for this session):**
   ```powershell
   $env:MONGO_URI = 'mongodb://localhost:27017/dashboard'
   $env:CLOUDINARY_CLOUD_NAME = 'your-cloud-name'
   $env:CLOUDINARY_API_KEY = '513552244259666'
   $env:CLOUDINARY_API_SECRET = 'W_hxnHUxAiJpthF9d-vMCQHeDow'
   $env:FIREBASE_PROJECT_ID = 'your-firebase-project-id'
   ```

3. **Start the development server:**
   ```powershell
   npm run dev
   ```

## API Endpoints

### Posts
- `GET /posts/feed` - Get published posts feed (public)
- `GET /posts/:id` - Get single post (public)
- `POST /posts` - Create new post (authenticated)
- `POST /posts/:id/publish` - Publish a draft post (authenticated)

### Uploads
- `POST /uploads/sign` - Get Cloudinary upload signature (authenticated)
- `POST /uploads/upload` - Server-side file upload (authenticated)
- `POST /uploads/complete` - Validate uploaded files (authenticated)

### Users
- `GET /users` - Get users list (authenticated)

## Sample Post Creation Request

```javascript
POST /posts
Authorization: Bearer <firebase-jwt-token>
Content-Type: application/json

{
  "title": "My First Post",
  "content": "<p>Hello world!</p>",
  "categories": ["tech", "news"],
  "tags": ["react", "mongodb"],
  "featuredImage": "https://example.com/image.jpg",
  "attachments": [
    {
      "type": "image",
      "url": "https://res.cloudinary.com/your-cloud/image/upload/v123456789/posts/file.jpg",
      "name": "photo.jpg"
    }
  ],
  "privacy": "public",
  "status": "published"
}
```

## Notes

- Posts require authentication via Firebase JWT tokens
- Files are uploaded to Cloudinary and URLs stored in post attachments
- HTML content is sanitized for security
- Rate limiting is enabled (100 requests per 15 minutes per IP)
- Posts support draft/published status workflow