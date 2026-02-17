# Real-Time Task Collaboration Platform

A full-stack real-time task collaboration platform (Trello/Notion hybrid) built with Django + React.

## 🚀 Features

- ✅ User Authentication (JWT)
- ✅ Real-time Updates (WebSocket)
- ✅ Drag & Drop Tasks
- ✅ Board Management
- ✅ List & Task CRUD
- ✅ Task Assignment
- ✅ Task Labels & Comments
- ✅ File Attachments
- ✅ Task Dependencies
- ✅ Activity Tracking
- ✅ Search & Filtering
- ✅ Analytics Dashboard
- ✅ Production Ready

## 🛠️ Tech Stack

### Backend
- **Framework**: Django 5.0 + Django REST Framework
- **Database**: MySQL 8.0
- **Real-time**: Django Channels (WebSocket)
- **Authentication**: JWT (Simple JWT)
- **API Docs**: drf-spectacular (OpenAPI 3.0)

### Frontend
- **Framework**: React 19 + Vite
- **State**: React Context + TanStack Query
- **Routing**: React Router v7
- **Data Fetching**: TanStack Query (React Query)
- **Drag & Drop**: dnd-kit
- **Styling**: Tailwind CSS

## 📋 Prerequisites

- Python 3.10+
- Node.js 18+
- MySQL 8.0+
- pip + npm

## 🏃 Quick Start

### 1. Clone the Repository

```bash
git clone <repository-url>
cd Task
```

### 2. Backend Setup

```bash
cd task-collaboration-backend

# Create virtual environment
python -m venv venv
source venv/bin/activate  # Windows: venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Create environment file
cp .env.example .env

# Edit .env and set your database credentials

# Create database
mysql -u root -p
CREATE DATABASE task_collaboration_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
EXIT;

# Run migrations
python manage.py makemigrations
python manage.py migrate

# Create superuser (optional)
python manage.py createsuperuser

# Run server
python manage.py runserver
```

Backend will run at: http://localhost:8000

API Documentation: http://localhost:8000/api/docs/

### 3. Frontend Setup

```bash
cd task-collaboration-frontend

# Install dependencies
npm install

# Create environment file
cp .env.example .env

# Run development server
npm run dev
```

Frontend will run at: http://localhost:5173

## 📁 Project Structure

```
Task/
├── task-collaboration-backend/    # Django Backend
│   ├── config/                    # Django settings
│   ├── apps/                      # Django apps
│   │   ├── authentication/        # Auth
│   │   ├── boards/                # Boards
│   │   ├── lists/                 # Lists
│   │   ├── tasks/                 # Tasks
│   │   ├── analytics/             # Analytics
│   │   └── realtime/              # WebSocket
│   ├── core/                      # Utilities
│   └── requirements.txt
│
├── task-collaboration-frontend/   # React Frontend
│   ├── src/
│   │   ├── components/            # React components
│   │   ├── context/               # Context providers
│   │   ├── pages/                 # Page components
│   │   ├── services/              # API & WebSocket
│   │   └── main.jsx
│   └── package.json
│
└── README.md
```

## 🏗️ Architecture

### System Architecture Overview

```
┌─────────────────────────────────────────────────────────────┐
│                         Frontend (React)                     │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐     │
│  │   Pages      │  │  Components  │  │   Context    │     │
│  └──────┬───────┘  └──────┬───────┘  └──────┬───────┘     │
│         │                 │                  │              │
│         └─────────────────┴──────────────────┘              │
│                           │                                  │
│                   ┌───────▼────────┐                        │
│                   │  API Service   │                        │
│                   │  (Axios)       │                        │
│                   └───────┬────────┘                        │
└───────────────────────────┼────────────────────────────────┘
                            │
                            │ HTTP/REST
                            │ WebSocket
                            │
┌───────────────────────────▼────────────────────────────────┐
│                    Backend (Django)                         │
│  ┌──────────────────────────────────────────────────────┐  │
│  │              API Layer (DRF Views)                    │  │
│  ├──────────────────────────────────────────────────────┤  │
│  │         Business Logic (Services/Serializers)         │  │
│  ├──────────────────────────────────────────────────────┤  │
│  │              Data Models (ORM)                        │  │
│  └──────────────────────────────────────────────────────┘  │
│                           │                                  │
│         ┌─────────────────┼─────────────────┐               │
│         │                 │                 │               │
│  ┌──────▼──────┐   ┌─────▼──────┐   ┌─────▼──────┐        │
│  │   MySQL     │   │   Redis    │   │  WebSocket │        │
│  │  Database   │   │  (Cache)   │   │  (Channels) │        │
│  └─────────────┘   └────────────┘   └────────────┘        │
└─────────────────────────────────────────────────────────────┘
```

### Frontend Architecture

**Component Structure:**
- **Pages**: Route-level components (Dashboard, Board, Login, etc.)
- **Feature Components**: Domain-specific components (TaskCard, ListColumn, etc.)
- **Common Components**: Reusable UI components (Modal, Toast, etc.)
- **Context Providers**: Global state management (Auth, Theme, WebSocket, Toast)
- **Services**: API client and WebSocket manager

**State Management:**
- **Server State**: TanStack Query (React Query) for API data caching
- **Client State**: React Context API for global UI state
- **Local State**: useState for component-level state

**Real-time Communication:**
- WebSocket connection via custom WebSocketManager
- Automatic reconnection with exponential backoff
- Event-based updates for task/list operations

### Backend Architecture

**App Structure:**
- **authentication**: User management, JWT tokens, preferences
- **boards**: Board CRUD, member management, permissions
- **lists**: List/column management, ordering
- **tasks**: Task CRUD, labels, comments, attachments, dependencies
- **analytics**: Dashboard metrics, board statistics
- **realtime**: WebSocket consumers, notifications
- **core**: Shared utilities (email, permissions, filters)

**API Design:**
- RESTful endpoints with proper HTTP methods
- Token-based authentication (JWT)
- Role-based permissions (Owner, Admin, Member, Viewer)
- OpenAPI/Swagger documentation at `/api/docs/`

**Real-time Implementation:**
- Django Channels for WebSocket support
- Redis channel layer for production scaling
- JWT authentication for WebSocket connections
- Board-specific rooms for targeted updates

**Database Design:**
- Relational model with foreign keys
- Optimized indexes for common queries
- Soft deletes for critical data
- JSON fields for flexible metadata (labels, preferences)

## 📊 Database Schema

- **users** - User accounts with email authentication
- **notification_preferences** - User notification settings
- **boards** - Project boards
- **board_members** - Board membership with roles (Owner, Admin, Member, Viewer)
- **lists** - Board lists/columns with position tracking
- **tasks** - Task cards with assignee, priority, due dates
- **labels** - Task labels/tags
- **comments** - Task comments
- **task_attachments** - File attachments
- **task_dependencies** - Task dependency relationships
- **task_templates** - Reusable task templates
- **activity_log** - Activity tracking
- **notifications** - User notifications

## 📡 API Documentation

### Base URL
```
Development: http://localhost:8000/api
Production: https://your-domain.com/api
```

### Authentication

All endpoints require JWT authentication (except register/login).

**Header:**
```
Authorization: Bearer <access_token>
```

#### Authentication Endpoints

| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| POST | `/api/auth/register/` | Register new user | No |
| POST | `/api/auth/login/` | Login user | No |
| POST | `/api/auth/logout/` | Logout user | Yes |
| POST | `/api/auth/refresh/` | Refresh access token | No |
| GET | `/api/auth/profile/` | Get user profile | Yes |
| PUT | `/api/auth/profile/` | Update user profile | Yes |
| GET | `/api/auth/users/search/` | Search users by email/username | Yes |

**Register Request:**
```json
{
  "username": "john_owner",
  "email": "john@example.com",
  "password": "Password123!",
  "first_name": "John",
  "last_name": "Owner"
}
```

**Login Request:**
```json
{
  "email": "john@example.com",
  "password": "Password123!"
}
```

**Login Response:**
```json
{
  "access": "eyJhbGciOiJIUzI1NiIs...",
  "refresh": "eyJhbGciOiJIUzI1NiIs...",
  "user": {
    "id": 1,
    "email": "john@example.com",
    "username": "john_owner",
    "first_name": "John",
    "last_name": "Owner"
  }
}
```

#### Board Endpoints

| Method | Endpoint | Description | Permissions |
|--------|----------|-------------|-------------|
| GET | `/api/boards/` | List user's boards | Member |
| POST | `/api/boards/` | Create new board | Authenticated |
| GET | `/api/boards/{id}/` | Get board details | Member |
| PUT | `/api/boards/{id}/` | Update board | Owner/Admin |
| DELETE | `/api/boards/{id}/` | Delete board | Owner |
| GET | `/api/boards/{id}/members/` | List board members | Member |
| POST | `/api/boards/{id}/members/` | Add member | Owner/Admin |
| DELETE | `/api/boards/members/{id}/` | Remove member | Owner/Admin |
| GET | `/api/boards/{id}/activity/` | Get activity log | Member |

**Create Board Request:**
```json
{
  "title": "My Project Board",
  "description": "Track project tasks",
  "background_color": "#3b82f6",
  "is_public": false
}
```

#### List Endpoints

| Method | Endpoint | Description | Permissions |
|--------|----------|-------------|-------------|
| GET | `/api/lists/board/{board_id}/lists/` | Get all lists | Member |
| POST | `/api/lists/board/{board_id}/lists/` | Create list | Member |
| GET | `/api/lists/{id}/` | Get list details | Member |
| PUT | `/api/lists/{id}/` | Update list | Member |
| DELETE | `/api/lists/{id}/` | Delete list | Member |
| POST | `/api/lists/reorder/` | Reorder lists | Member |

#### Task Endpoints

| Method | Endpoint | Description | Permissions |
|--------|----------|-------------|-------------|
| GET | `/api/tasks/list/{list_id}/tasks/` | Get list tasks | Member |
| POST | `/api/tasks/list/{list_id}/tasks/` | Create task | Member |
| GET | `/api/tasks/{id}/` | Get task details | Member |
| PUT | `/api/tasks/{id}/` | Update task | Member |
| DELETE | `/api/tasks/{id}/` | Delete task | Owner/Admin |
| POST | `/api/tasks/{id}/assign/` | Assign task | Member |
| POST | `/api/tasks/{id}/unassign/` | Unassign task | Member |
| POST | `/api/tasks/move/` | Move task between lists | Member |
| GET | `/api/tasks/search/` | Search tasks | Member |
| POST | `/api/tasks/bulk-update/` | Bulk update tasks | Member |

**Create Task Request:**
```json
{
  "title": "Implement login page",
  "description": "Create responsive login form with validation",
  "priority": "high",
  "due_date": "2025-02-20T10:00:00Z",
  "assignee": 2
}
```

#### Task Labels Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/tasks/{task_id}/labels/` | Create label |
| PUT | `/api/tasks/labels/{label_id}/` | Update label |
| DELETE | `/api/tasks/labels/{label_id}/delete/` | Delete label |

#### Task Comments Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/tasks/{task_id}/comments/` | Get task comments |
| POST | `/api/tasks/{task_id}/comments/` | Add comment |
| PUT | `/api/tasks/comments/{comment_id}/` | Update comment (own) |
| DELETE | `/api/tasks/comments/{comment_id}/delete/` | Delete comment (own) |

#### Task Attachments Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/tasks/{task_id}/attachments/` | Get task attachments |
| POST | `/api/tasks/{task_id}/attachments/` | Upload attachment |
| GET | `/api/tasks/attachments/{attachment_id}/download/` | Download attachment |
| DELETE | `/api/tasks/attachments/{attachment_id}/delete/` | Delete attachment |

#### Task Dependencies Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/tasks/{task_id}/dependencies/` | Get task dependencies |
| POST | `/api/tasks/{task_id}/dependencies/add/` | Add dependency |
| DELETE | `/api/tasks/dependencies/{dependency_id}/delete/` | Remove dependency |
| GET | `/api/tasks/{task_id}/dependencies/search/` | Search tasks for dependencies |

#### Task Templates Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/templates/` | List task templates |
| POST | `/api/templates/` | Create task template |
| GET | `/api/templates/{id}/` | Get template details |
| PUT | `/api/templates/{id}/` | Update template |
| DELETE | `/api/templates/{id}/` | Delete template |
| POST | `/api/templates/{template_id}/create-task/` | Create task from template |

#### Analytics Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/analytics/board/{board_id}/` | Get board analytics |
| GET | `/api/analytics/dashboard/` | Get user dashboard |

#### WebSocket Connection

**URL:** `ws://localhost:8000/ws/boards/{board_id}/?token={jwt_token}`

**Events:**
- `task.created` - New task created
- `task.updated` - Task details updated
- `task.deleted` - Task deleted
- `task.moved` - Task moved between lists
- `list.created` - New list created
- `list.deleted` - List deleted
- `member.added` - Board member added

### Full API Documentation

Interactive API documentation available at:
- **Swagger UI**: http://localhost:8000/api/docs/
- **ReDoc**: http://localhost:8000/api/redoc/
- **OpenAPI Schema**: http://localhost:8000/api/schema/

## 📝 Demo Credentials

Use these pre-configured accounts to explore the platform:

| Username | Email | Password | Role | Permissions |
|----------|-------|----------|------|-------------|
| john_owner | john@example.com | Password123! | Board Owner | Full access to create/edit/delete boards, lists, tasks, members |
| sarah_admin | sarah@example.com | SecurePass123! | Board Admin | Can manage boards, lists, tasks, and members |
| mike_member | mike@example.com | SecurePass123! | Board Member | Can create/edit tasks and lists |
| emma_viewer | emma@example.com | SecurePass123! | Board Viewer | Read-only access to boards, lists, tasks |

**Note:** These users have been pre-configured with sample boards and tasks for demonstration.

**Setup Demo Users:**
```bash
cd task-collaboration-backend
python manage.py shell
# Then run the script to create demo users (or use management command if available)
```

## 🧪 Testing

### Backend Tests
```bash
cd task-collaboration-backend

# Run all tests
pytest

# Run with coverage
pytest --cov=apps --cov-report=html

# Run specific app tests
pytest apps/authentication/tests/ -v
pytest apps/boards/tests/ -v
pytest apps/lists/tests/ -v
pytest apps/tasks/tests/ -v
pytest apps/analytics/tests/ -v
pytest apps/realtime/tests/ -v
```

**Test Coverage:**
- 93+ backend tests covering all major functionality
- ~95% code coverage
- Tests for auth, boards, lists, tasks, analytics, WebSocket

### Frontend Tests
```bash
cd task-collaboration-frontend

# Run tests
npm run test

# Run with UI (interactive)
npm run test:ui

# Run with coverage
npm run test:coverage

# Watch mode
npm run test -- --watch
```

**Test Coverage:**
- 102+ frontend tests covering components and pages
- ~90-95% code coverage
- Tests for all major components, contexts, and features

## 🚢 Deployment

### Backend (Production)

1. Set environment variables:
   ```env
   DEBUG=False
   SECRET_KEY=<strong-random-key>
   ALLOWED_HOSTS=your-domain.com
   DB_NAME=production_db
   DB_USER=production_user
   DB_PASSWORD=<strong-password>
   DB_HOST=production-db-host
   REDIS_URL=redis://redis-host:6379/0
   CORS_ALLOWED_ORIGINS=https://your-frontend-domain.com
   ```

2. Run with Gunicorn + Uvicorn:
   ```bash
   gunicorn config.asgi:application -k uvicorn.workers.UvicornWorker --bind 0.0.0.0:8000 --workers 4
   ```

3. Use Nginx as reverse proxy:
   ```nginx
   location /api/ {
       proxy_pass http://127.0.0.1:8000;
       proxy_set_header Host $host;
       proxy_set_header X-Real-IP $remote_addr;
   }

   location /ws/ {
       proxy_pass http://127.0.0.1:8000;
       proxy_http_version 1.1;
       proxy_set_header Upgrade $http_upgrade;
       proxy_set_header Connection "upgrade";
   }
   ```

### Frontend (Production)

1. Build the app:
   ```bash
   npm run build
   ```

2. Deploy `dist/` folder to:
   - Vercel
   - Netlify
   - AWS S3 + CloudFront
   - Nginx

3. Set environment variables:
   ```env
   VITE_API_URL=https://your-api-domain.com/api
   VITE_WS_URL=wss://your-api-domain.com/ws
   ```

## 🔧 Configuration

### Backend (.env)
```env
SECRET_KEY=your-secret-key
DEBUG=True
DB_NAME=task_collaboration_db
DB_USER=root
DB_PASSWORD=
DB_HOST=localhost
DB_PORT=3306
REDIS_URL=redis://localhost:6379/0
CORS_ALLOWED_ORIGINS=http://localhost:5173
JWT_ACCESS_TOKEN_LIFETIME=60
JWT_REFRESH_TOKEN_LIFETIME=1440
```

### Frontend (.env)
```env
VITE_API_URL=http://localhost:8000/api
VITE_WS_URL=ws://localhost:8000/ws
```

## 💡 Assumptions & Trade-offs

### Assumptions

1. **Single-tenant Architecture**
   - Application designed for single organization use
   - All users share the same database
   - No multi-tenancy isolation required

2. **User Registration**
   - Open registration allowed (anyone can sign up)
   - Email verification not implemented (can be added)
   - Password requirements: minimum 8 characters

3. **Real-time Updates**
   - WebSocket connections assumed to be stable
   - Fallback to polling not implemented
   - Best effort delivery (no message queuing)

4. **File Storage**
   - Files stored locally on server filesystem
   - No CDN integration (can be added for production)
   - 10MB file size limit per attachment

5. **Database Scaling**
   - Single MySQL instance for development
   - No read replicas implemented
   - No sharding strategy

### Trade-offs

#### 1. State Management Choice
**Decision:** React Context API + TanStack Query

**Pros:**
- Simple, no external state library dependency
- Built-in React hooks
- React Query handles server state caching perfectly

**Cons:**
- Context can cause unnecessary re-renders
- More boilerplate than Redux/Zustand for complex state

**Alternative considered:** Redux Toolkit
**Why not chosen:** Overkill for this application size

#### 2. Real-time Implementation
**Decision:** Django Channels with Redis

**Pros:**
- Native Django integration
- Bi-directional communication
- Efficient for real-time updates

**Cons:**
- Adds infrastructure complexity (Redis)
- More difficult to scale than HTTP
- Connection management overhead

**Alternative considered:** Polling with intervals
**Why not chosen:** Poor user experience, higher server load

#### 3. Database Choice
**Decision:** MySQL instead of PostgreSQL

**Pros:**
- Familiar to most developers
- Good for transactional workloads
- Wide hosting support

**Cons:**
- Less advanced features than PostgreSQL
- No native JSONB support (using JSON field)
- Limited full-text search capabilities

**Alternative considered:** PostgreSQL
**Why not chosen:** Project requirements didn't need advanced features

#### 4. Authentication Strategy
**Decision:** JWT with access/refresh tokens

**Pros:**
- Stateless authentication
- Easy mobile app integration
- No server-side session storage

**Cons:**
- Token revocation difficult
- Access tokens valid until expiration
- Requires refresh token rotation

**Alternative considered:** Session-based authentication
**Why not chosen:** Not ideal for future mobile app API

#### 5. Frontend Build Tool
**Decision:** Vite instead of Webpack

**Pros:**
- Faster development server startup
- Simpler configuration
- Better hot module replacement

**Cons:**
- Smaller ecosystem than Webpack
- Fewer plugins available
- Newer technology (less battle-tested)

**Alternative considered:** Create React App
**Why not chosen:** Vite provides better DX and is more modern

#### 6. Testing Approach
**Decision:** Pytest (backend) + Vitest (frontend)

**Pros:**
- Fast test execution
- Modern testing APIs
- Good IDE integration

**Cons:**
- Less mature than Jest for frontend
- Some plugins still in beta

**Alternative considered:** Django tests + Jest
**Why not chosen:** Pytest more powerful, Vitest faster than Jest

### Known Limitations

1. **No Email Service** - Email templates exist but SMTP configuration needed
2. **No Rate Limiting** - API endpoints lack rate limiting (use Django Ratelimit)
3. **No Caching** - Redis installed but not used for caching
4. **No Background Jobs** - Celery configured but no async tasks
5. **No File Compression** - Images not optimized on upload
6. **No Audit Logging** - Activity logs exist but no comprehensive audit trail
7. **No Data Export** - Users can't export their data
8. **No 2FA** - Two-factor authentication not implemented

### Future Improvements

1. **Performance**
   - Add Redis caching for frequently accessed data
   - Implement database query optimization
   - Add pagination to all list endpoints

2. **Features**
   - Email notifications (SMTP integration)
   - Task due date reminders (Celery beat)
   - File preview functionality
   - Advanced search with filters
   - Board templates
   - Dark mode preference sync across devices

3. **Security**
   - Rate limiting per user
   - CSRF protection for API
   - IP-based blocking
   - 2FA authentication

4. **Scalability**
   - Database read replicas
   - CDN for static assets
   - Load balancing for multiple backend instances
   - Message queue for async operations

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📄 License

MIT License - see LICENSE file for details

## 👥 Authors

- Built for Full Stack Engineer Interview Assignment

## 🙏 Acknowledgments

- Django REST Framework
- React + Vite
- TanStack Query
- dnd-kit
- Tailwind CSS
- Django Channels
