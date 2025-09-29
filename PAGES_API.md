# Pages API Documentation

## Overview
WordPress-style Pages management system for creating and managing static pages with hierarchy, templates, SEO settings, and navigation control.

## Data Model

### Page Schema
```javascript
{
  title: String (required, max 200 chars),
  slug: String (unique, auto-generated from title),
  content: String (rich HTML content),
  status: Enum ['draft', 'published', 'trash'],
  parentId: ObjectId (reference to parent Page),
  order: Number (for navigation ordering, default 0),
  template: String (default 'default'),
  authorId: ObjectId (reference to User, required),
  excerpt: String (max 320 chars),
  featuredImage: String (image URL),
  seoTitle: String (max 100 chars),
  metaDescription: String (max 160 chars),
  publishedAt: Date (auto-set when published),
  viewCount: Number (incremented on public views),
  createdAt: Date,
  updatedAt: Date
}
```

## API Endpoints

### Public Endpoints

#### Get Page by Slug
```
GET /pages/slug/:slug
```
**Description:** Retrieve a published page by its slug for public viewing.

**Parameters:**
- `slug` (path): URL slug of the page

**Response:**
```json
{
  "success": true,
  "page": {
    "_id": "...",
    "title": "About Us",
    "slug": "about-us",
    "content": "<p>Rich HTML content...</p>",
    "status": "published",
    "template": "default",
    "featuredImage": "https://...",
    "seoTitle": "About Our Company",
    "metaDescription": "Learn more about our company...",
    "publishedAt": "2025-01-01T00:00:00.000Z",
    "viewCount": 42,
    "authorId": { "fullName": "John Doe" }
  }
}
```

### Protected Endpoints (Require Authentication)

#### List Pages
```
GET /pages
```
**Query Parameters:**
- `status` (optional): Filter by status (draft, published, trash, all)
- `search` (optional): Search in title, content, or slug
- `limit` (optional): Number of results per page (default: 50)
- `page` (optional): Page number for pagination (default: 1)
- `sortBy` (optional): Sort field (default: updatedAt)
- `sortOrder` (optional): Sort direction (asc, desc, default: desc)

**Response:**
```json
{
  "success": true,
  "pages": [...],
  "pagination": {
    "current": 1,
    "total": 5,
    "count": 23
  },
  "statusCounts": {
    "draft": 10,
    "published": 12,
    "trash": 1
  }
}
```

#### Get Single Page
```
GET /pages/:id
```
**Parameters:**
- `id` (path): Page ID

**Response:**
```json
{
  "success": true,
  "page": {
    // Full page object with populated relations
    "parentId": { "title": "Parent Page", "slug": "parent" },
    "authorId": { "fullName": "John Doe", "email": "john@example.com" },
    "children": [
      { "_id": "...", "title": "Child Page", "slug": "child", "status": "published" }
    ]
  }
}
```

#### Create Page
```
POST /pages
```
**Body:**
```json
{
  "title": "New Page",
  "slug": "new-page", // Optional, auto-generated from title
  "content": "<p>Page content...</p>",
  "status": "draft", // Optional, default: draft
  "parentId": null, // Optional, for hierarchy
  "order": 0, // Optional, for navigation ordering
  "template": "default", // Optional
  "excerpt": "Brief description...",
  "featuredImage": "https://...",
  "seoTitle": "SEO Title",
  "metaDescription": "SEO description..."
}
```

**Response:**
```json
{
  "success": true,
  "page": { /* created page object */ }
}
```

#### Update Page
```
PUT /pages/:id
```
**Parameters:**
- `id` (path): Page ID

**Body:** Same as Create Page (all fields optional)

**Permissions:** Only the author or admin can update a page.

**Response:**
```json
{
  "success": true,
  "page": { /* updated page object */ }
}
```

#### Delete Page (Soft Delete)
```
DELETE /pages/:id
```
**Parameters:**
- `id` (path): Page ID

**Permissions:** Only the author or admin can delete a page.

**Behavior:** Moves page to 'trash' status instead of hard deletion.

**Note:** Cannot delete pages that have child pages.

**Response:**
```json
{
  "success": true,
  "message": "Page moved to trash"
}
```

#### Bulk Actions
```
POST /pages/bulk-action
```
**Body:**
```json
{
  "action": "publish", // publish, draft, trash, restore
  "pageIds": ["id1", "id2", "id3"]
}
```

**Available Actions:**
- `publish`: Set status to published and update publishedAt
- `draft`: Set status to draft
- `trash`: Move to trash (soft delete)
- `restore`: Restore from trash to draft status

**Response:**
```json
{
  "success": true,
  "message": "3 pages published"
}
```

## Frontend Components

### PagesList.jsx
Admin interface for managing pages with:
- Search and filtering by status
- Bulk actions (publish, draft, trash, restore)
- Hierarchical display with indentation
- Status badges and action buttons
- Pagination support

**Route:** `/pages` (admin only)

### PageEditor.jsx
Page creation and editing interface with:
- Rich text editor (ReactQuill)
- Page attributes (parent, template, order, status)
- SEO settings (title, description, featured image)
- Navigation controls (menu visibility, labels)
- Auto-slug generation
- Template selection
- Featured image upload

**Routes:** 
- `/pages/new` (create new page)
- `/pages/:id` (edit existing page)

### PageView.jsx
Public page viewing component with:
- Template-based styling
- SEO meta tag updates
- Featured image display
- Responsive design
- Error handling (404 for missing pages)

**Route:** `/page/:slug` (public, no auth required)

## Templates

Available page templates:
- `default`: Standard page with moderate width
- `full-width`: Content spans full browser width
- `landing`: Marketing/promotional layout with wider content area
- `contact`: Narrow layout optimized for contact forms
- `blank`: Minimal styling, maximum flexibility

## Usage Examples

### Creating a New Page
1. Navigate to `/pages` in admin
2. Click "Add New Page" 
3. Enter title (slug auto-generates)
4. Select parent page if needed
5. Choose template
6. Set SEO fields
7. Write content using rich text editor
8. Save as draft or publish immediately

### Viewing a Published Page
Public pages are accessible at `/page/:slug`. For example:
- `/page/about-us`
- `/page/contact`
- `/page/privacy-policy`

### Page Hierarchy
Pages can be nested with parent-child relationships:
- Parent: "Company" (slug: `company`)
- Child: "About Us" (slug: `about-us`, parent: company)
- Child: "Team" (slug: `team`, parent: company)

### API Integration
```javascript
// Fetch a public page
const response = await fetch('/pages/slug/about-us');
const { page } = await response.json();

// Create a new page (authenticated)
const response = await fetch('/pages', {
  method: 'POST',
  headers: {
    'Authorization': `Bearer ${token}`,
    'Content-Type': 'application/json'
  },
  body: JSON.stringify({
    title: 'New Page',
    content: '<p>Content here</p>',
    status: 'published'
  })
});
```

## Security Notes

- All write operations require Firebase authentication
- Users can only edit/delete their own pages (unless admin)
- Public page viewing requires `status: 'published'`
- Slug uniqueness is automatically enforced
- Circular parent references are prevented
- Child pages must be deleted before parent pages

## Error Handling

Common error scenarios:
- **400 Bad Request**: Missing required fields, invalid parent ID, circular references
- **401 Unauthorized**: Missing or invalid authentication token
- **403 Forbidden**: Insufficient permissions (not author or admin)
- **404 Not Found**: Page doesn't exist or isn't published (for public routes)
- **409 Conflict**: Slug already exists (handled by auto-increment suffix)