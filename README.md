# NoteHub - Collaborative Note-taking App

A OneNote-like collaborative note-taking application with real-time editing, rich text support, and one-click Docker deployment.

## Features

- **Hierarchical Organization**: Notebooks > Sections > Pages
- **Rich Text Editor**: Powered by TipTap with support for headings, lists, code blocks, tables, and images
- **Real-time Collaboration**: Multiple users can edit the same page simultaneously using Yjs CRDT
- **Sharing**: Share notebooks with other users with view or edit permissions
- **Comments**: Add comments to pages for collaboration
- **Security**: JWT authentication, automatic dependency auditing

## Quick Start

### One-command Deployment

```bash
# Clone the repository
git clone https://github.com/200210xsb/NoteHub.git
cd NoteHub

# Start all services
docker-compose up -d

# View logs
docker-compose logs -f
```

The app will be available at `http://localhost`

### Manual Development

#### Backend (NestJS)

```bash
cd server
npm install
npx prisma generate
npx prisma db push
npm run start:dev
```

#### Frontend (React)

```bash
cd client
npm install
npm run dev
```

## Architecture

```
┌─────────────────────────────────────────┐
│              Nginx (Port 80)            │
│         Reverse Proxy + Static           │
└─────────────────────────────────────────┘
                    │
        ┌───────────┴───────────┐
        ▼                     ▼
┌───────────────┐     ┌───────────────┐
│  React (3000) │     │  NestJS (4000)│
│   Frontend    │     │    Backend    │
└───────────────┘     └───────────────┘
                            │
                            ▼
                    ┌───────────────┐
                    │  PostgreSQL   │
                    │   (5432)      │
                    └───────────────┘
```

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `JWT_SECRET` | JWT signing secret | `your-super-secret-jwt-key-change-in-production` |
| `JWT_EXPIRES_IN` | Access token expiry | `15m` |
| `JWT_REFRESH_EXPIRES_IN` | Refresh token expiry | `7d` |

## API Endpoints

### Authentication

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/register` | Register new user |
| POST | `/api/auth/login` | Login |
| POST | `/api/auth/refresh` | Refresh token |
| GET | `/api/auth/me` | Get current user |

### Notebooks

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/notebooks` | List notebooks |
| POST | `/api/notebooks` | Create notebook |
| GET | `/api/notebooks/:id` | Get notebook |
| PUT | `/api/notebooks/:id` | Update notebook |
| DELETE | `/api/notebooks/:id` | Delete notebook |

### Sections

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/sections/notebook/:notebookId` | Create section |
| PUT | `/api/sections/:id` | Update section |
| DELETE | `/api/sections/:id` | Delete section |

### Pages

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/pages/section/:sectionId` | Create page |
| GET | `/api/pages/:id` | Get page |
| PUT | `/api/pages/:id` | Update page |
| DELETE | `/api/pages/:id` | Delete page |

### Sharing

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/notebooks/:id/shares` | Share notebook |
| GET | `/api/notebooks/:id/shares` | List shares |
| DELETE | `/api/notebooks/:id/shares/:userId` | Remove share |

### Comments

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/pages/:pageId/comments` | List comments |
| POST | `/api/pages/:pageId/comments` | Add comment |
| DELETE | `/api/comments/:id` | Delete comment |

## Tech Stack

- **Frontend**: React, Vite, TailwindCSS, shadcn/ui, TipTap, Yjs
- **Backend**: NestJS, TypeScript, Prisma
- **Database**: PostgreSQL
- **Real-time**: Socket.io, Yjs
- **Deployment**: Docker Compose, Nginx

## License

MIT
