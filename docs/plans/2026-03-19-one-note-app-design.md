# OneNote-like Note-taking Website Design

## Project Overview

- **Project Name**: NoteHub
- **Type**: Full-stack Web Application (Note-taking Platform)
- **Core Functionality**: A collaborative note-taking application similar to Microsoft OneNote with rich text editing, real-time collaboration, and hierarchical organization
- **Target Users**: Individuals and teams who need to organize notes, collaborate on documents, and share knowledge

## Technology Stack

| Layer | Technology | Justification |
|-------|------------|---------------|
| Frontend | React + Vite + shadcn/ui + TailwindCSS | Modern frontend with excellent DX and component library |
| Backend | NestJS + TypeScript | Modular architecture, strong typing, decorator-based API |
| Database | PostgreSQL + Prisma ORM | Robust relational DB with JSONB for flexible schema |
| Real-time | Socket.io + Yjs (CRDT) | Real-time collaboration with conflict resolution |
| Auth | JWT + bcrypt | Stateless authentication with secure password hashing |
| Deployment | Docker Compose | One-command deployment with Nginx reverse proxy |

## Architecture Overview

```
┌─────────────────────────────────────────────────────────┐
│                      Client (React)                     │
│  ┌─────────┐  ┌─────────┐  ┌─────────┐  ┌─────────────┐ │
│  │  Auth   │  │ Notebooks│  │ Editor  │  │ Collaboration│ │
│  └─────────┘  └─────────┘  └─────────┘  └─────────────┘ │
└─────────────────────────────────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────┐
│                   Nginx (Reverse Proxy)                  │
└─────────────────────────────────────────────────────────┘
                            │
              ┌─────────────┴─────────────┐
              ▼                           ▼
┌─────────────────────────┐   ┌─────────────────────────┐
│    NestJS Backend       │   │   Socket.io Server      │
│  ┌───────────────────┐  │   │   (Real-time Collab)    │
│  │ Auth Module       │  │   └─────────────────────────┘
│  │ Notebook Module   │  │
│  │ Page Module       │  │
│  │ Share Module      │  │
│  │ Comment Module    │  │
│  └───────────────────┘  │
└─────────────────────────┘
              │
              ▼
┌─────────────────────────┐
│    PostgreSQL + Prisma  │
└─────────────────────────┘
```

## Data Models

### User
```prisma
model User {
  id            String    @id @default(uuid())
  email         String    @unique
  username      String    @unique
  passwordHash  String
  createdAt     DateTime  @default(now())
  updatedAt     DateTime  @updatedAt
  notebooks     Notebook[]
  comments      Comment[]
}
```

### Notebook
```prisma
model Notebook {
  id          String    @id @default(uuid())
  title       String
  description String?
  ownerId     String
  owner       User      @relation(fields: [ownerId], references: [id])
  sections    Section[]
  shares      Share[]
  createdAt   DateTime  @default(now())
  updatedAt   DateTime  @updatedAt
}
```

### Section (分区)
```prisma
model Section {
  id          String    @id @default(uuid())
  title       String
  order       Int
  notebookId  String
  notebook    Notebook  @relation(fields: [notebookId], references: [id])
  pages       Page[]
  createdAt   DateTime  @default(now())
  updatedAt   DateTime  @updatedAt
}
```

### Page
```prisma
model Page {
  id          String    @id @default(uuid())
  title       String
  content     Json      // TipTap document structure
  sectionId   String
  section     Section   @relation(fields: [sectionId], references: [id])
  comments    Comment[]
  createdAt   DateTime  @default(now())
  updatedAt   DateTime  @updatedAt
}
```

### Share
```prisma
model Share {
  id          String    @id @default(uuid())
  notebookId  String
  notebook    Notebook  @relation(fields: [notebookId], references: [id])
  sharedWith  String    // User ID
  permission  String    // 'view' | 'edit'
  createdAt   DateTime  @default(now())
}
```

### Comment
```prisma
model Comment {
  id        String   @id @default(uuid())
  content   String
  pageId    String
  page      Page    @relation(fields: [pageId], references: [id])
  authorId  String
  author    User    @relation(fields: [authorId], references: [id])
  createdAt DateTime @default(now())
}
```

## Module Design

### 1. Auth Module
- **Endpoints**:
  - `POST /auth/register` - User registration
  - `POST /auth/login` - User login, returns JWT
  - `POST /auth/refresh` - Refresh JWT token
  - `GET /auth/me` - Get current user profile
- **Security**:
  - Password hashed with bcrypt (12 rounds)
  - JWT access token (15min) + refresh token (7 days)
  - Rate limiting on auth endpoints

### 2. Notebook Module
- **Endpoints**:
  - `GET /notebooks` - List user's notebooks (owned + shared)
  - `POST /notebooks` - Create notebook
  - `GET /notebooks/:id` - Get notebook details with sections
  - `PUT /notebooks/:id` - Update notebook
  - `DELETE /notebooks/:id` - Delete notebook
- **Permissions**: Owner or shared user

### 3. Section Module
- **Endpoints**:
  - `POST /notebooks/:notebookId/sections` - Create section
  - `PUT /sections/:id` - Update section
  - `DELETE /sections/:id` - Delete section
  - `PUT /sections/reorder` - Reorder sections

### 4. Page Module
- **Endpoints**:
  - `POST /sections/:sectionId/pages` - Create page
  - `GET /pages/:id` - Get page with content
  - `PUT /pages/:id` - Update page content
  - `DELETE /pages/:id` - Delete page
- **Content Format**: TipTap JSON document

### 5. Share Module
- **Endpoints**:
  - `POST /notebooks/:id/share` - Share notebook with user
  - `DELETE /notebooks/:id/share/:userId` - Remove share
  - `GET /notebooks/:id/shares` - List all shares

### 6. Comment Module
- **Endpoints**:
  - `GET /pages/:pageId/comments` - List comments
  - `POST /pages/:pageId/comments` - Add comment
  - `DELETE /comments/:id` - Delete comment

## Real-time Collaboration Design

### WebSocket Events
```typescript
// Client -> Server
'page:join'      // Join collaborative editing session
'page:leave'     // Leave session
'page:update'    // Send Yjs update

// Server -> Client
'page:users'     // Users currently editing
'page:sync'      // Full document sync
'page:update'    // Receive Yjs update from others
```

### CRDT Implementation (Yjs)
- Each page has a Y.Doc stored in memory (Redis for scaling)
- Changes are propagated via WebSocket
- On join, client receives full document state
- Conflict resolution handled automatically by Yjs

## Security Implementation

### Automatic Dependency Audit
```yaml
# docker-compose.yml includes security scanning
  snyk:
    image: snyk/snyk:alpine
    command: test --json > /tmp/snyk-report.json
    # Runs weekly via cron
```

### Security Headers (Nginx)
```nginx
add_header X-Frame-Options "SAMEORIGIN";
add_header X-Content-Type-Options "nosniff";
add_header X-XSS-Protection "1; mode=block";
add_header Strict-Transport-Security "max-age=31536000";
```

### Input Validation
- Class-validator for API validation
- Sanitize HTML content to prevent XSS
- CSRF protection via SameSite cookies

## Project Structure

```
notehub/
├── client/                    # React frontend
│   ├── src/
│   │   ├── components/        # Reusable UI components
│   │   ├── pages/             # Page components
│   │   ├── hooks/             # Custom React hooks
│   │   ├── lib/               # Utilities (api client, auth, etc.)
│   │   ├── stores/            # Zustand stores for state
│   │   └── App.tsx
│   ├── public/
│   └── package.json
├── server/                    # NestJS backend
│   ├── src/
│   │   ├── modules/           # Feature modules
│   │   │   ├── auth/
│   │   │   ├── notebook/
│   │   │   ├── page/
│   │   │   ├── section/
│   │   │   ├── share/
│   │   │   └── comment/
│   │   ├── common/            # Shared utilities
│   │   ├── prisma/            # Prisma schema & client
│   │   └── main.ts
│   └── package.json
├── nginx/                     # Nginx configuration
│   └── nginx.conf
├── docker-compose.yml         # One-command deployment
└── README.md
```

## Docker Compose Configuration

```yaml
version: '3.8'

services:
  # Frontend
  client:
    build: ./client
    ports:
      - "3000:80"
    depends_on:
      - server
    networks:
      - notehub-network

  # Backend
  server:
    build: ./server
    ports:
      - "4000:4000"
    environment:
      - DATABASE_URL=postgresql://notehub:notehub123@db:5432/notehub
      - JWT_SECRET=${JWT_SECRET}
    depends_on:
      - db
    networks:
      - notehub-network

  # Database
  db:
    image: postgres:15-alpine
    environment:
      - POSTGRES_USER=notehub
      - POSTGRES_PASSWORD=notehub123
      - POSTGRES_DB=notehub
    volumes:
      - postgres_data:/var/lib/postgresql/data
    networks:
      - notehub-network

  # Nginx Reverse Proxy
  nginx:
    image: nginx:alpine
    ports:
      - "80:80"
    volumes:
      - ./nginx/nginx.conf:/etc/nginx/nginx.conf:ro
    depends_on:
      - client
      - server
    networks:
      - notehub-network

volumes:
  postgres_data:

networks:
  notehub-network:
    driver: bridge
```

## Implementation Phases

### Phase 1: Project Setup
1. Initialize monorepo structure
2. Set up Docker Compose
3. Configure NestJS with Prisma
4. Set up React with Vite
5. Configure Nginx

### Phase 2: Core Features
1. User authentication (register/login/JWT)
2. Notebook CRUD
3. Section management
4. Page creation and editing
5. Basic UI layout

### Phase 3: Rich Text Editor
1. Integrate TipTap editor
2. Support headings, lists, bold, italic
3. Image upload support
4. Code block syntax highlighting
5. Table insertion

### Phase 4: Collaboration
1. WebSocket setup with Socket.io
2. Yjs integration for CRDT
3. Real-time cursor presence
4. Automatic conflict resolution

### Phase 5: Sharing & Comments
1. Share notebooks with users
2. Permission management (view/edit)
3. Page comments system
4. @mention functionality

### Phase 6: Security & Polish
1. Dependency audit automation
2. Security headers
3. Input validation
4. Error handling
5. Loading states & notifications

## Success Criteria

1. User can register and login
2. User can create notebooks with sections and pages
3. User can edit pages with rich text
4. Multiple users can edit same page simultaneously
5. Users can share notebooks with others
6. Users can comment on pages
7. All dependencies are automatically audited for vulnerabilities
8. One-command deployment via docker-compose
