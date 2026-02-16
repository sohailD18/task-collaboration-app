# Task Collaboration Platform - Backend

Real-time task collaboration platform API (similar to Trello/Notion hybrid).

## Tech Stack

- **Framework**: Django 5.0 + Django REST Framework
- **Database**: MySQL
- **Real-time**: Django Channels (WebSocket)
- **Authentication**: JWT (Simple JWT)
- **API Documentation**: drf-spectacular (OpenAPI 3.0)

## Features

- ✅ JWT Authentication
- ✅ Board Management (CRUD)
- ✅ List Management (CRUD + Reordering)
- ✅ Task Management (CRUD + Moving + Assignment)
- ✅ Real-time Updates (WebSocket)
- ✅ Activity Logging
- ✅ Search & Filtering
- ✅ Pagination

## Prerequisites

- Python 3.10+
- MySQL 8.0+
- pip

## Installation

1. **Clone the repository**
   ```bash
   cd task-collaboration-backend
   ```

2. **Create virtual environment**
   ```bash
   python -m venv venv
   source venv/bin/activate  # On Windows: venv\Scripts\activate
   ```

3. **Install dependencies**
   ```bash
   pip install -r requirements.txt
   ```

4. **Create environment file**
   ```bash
   cp .env.example .env
   ```
   Edit `.env` and configure:
   - `SECRET_KEY` - Generate a secret key
   - `DB_NAME` - Database name
   - `DB_USER` - Database user
   - `DB_PASSWORD` - Database password
   - `DB_HOST` - Database host
   - `DB_PORT` - Database port (default: 3306)

5. **Create MySQL database**
   ```sql
   CREATE DATABASE task_collaboration_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
   ```

6. **Run migrations**
   ```bash
   python manage.py makemigrations
   python manage.py migrate
   ```

7. **Create superuser (optional)**
   ```bash
   python manage.py createsuperuser
   ```

8. **Run development server**
   ```bash
   python manage.py runserver
   ```

## API Documentation

Once the server is running, visit:
- Swagger UI: http://localhost:8000/api/docs/
- ReDoc: http://localhost:8000/api/redoc/
- Schema: http://localhost:8000/api/schema/

## API Endpoints

### Authentication
```
POST   /api/auth/register/     - Register new user
POST   /api/auth/login/        - Login and get JWT token
POST   /api/auth/logout/       - Logout
POST   /api/auth/refresh/      - Refresh JWT token
GET    /api/auth/profile/      - Get current user profile
PUT    /api/auth/profile/      - Update profile
```

### Boards
```
GET    /api/boards/            - List all user boards (paginated)
POST   /api/boards/            - Create new board
GET    /api/boards/{id}/       - Get board details
PUT    /api/boards/{id}/       - Update board
DELETE /api/boards/{id}/       - Delete board
GET    /api/boards/{id}/activity/  - Get board activity log
```

### Lists
```
GET    /api/lists/board/{board_id}/lists/  - Get all lists in board
POST   /api/lists/board/{board_id}/lists/  - Create new list
PUT    /api/lists/{id}/               - Update list
DELETE /api/lists/{id}/               - Delete list
POST   /api/lists/reorder/           - Reorder lists
```

### Tasks
```
GET    /api/tasks/list/{list_id}/tasks/    - Get tasks in list
POST   /api/tasks/list/{list_id}/tasks/    - Create task
GET    /api/tasks/{id}/               - Get task details
PUT    /api/tasks/{id}/               - Update task
DELETE /api/tasks/{id}/               - Delete task
POST   /api/tasks/{id}/assign/        - Assign user to task
DELETE /api/tasks/{id}/unassign/      - Unassign task
POST   /api/tasks/move/               - Move task between lists
POST   /api/tasks/bulk-update/        - Bulk update tasks
GET    /api/tasks/search/             - Search tasks
```

### WebSocket
```
ws://localhost:8000/ws/boards/{board_id}/  - Connect to board for real-time updates
```

## Database Schema

### Users
- id, username, email, password_hash, first_name, last_name, avatar_url, created_at, updated_at

### Boards
- id, title, description, owner_id, background_color, is_public, created_at, updated_at

### Board Members
- id, board_id, user_id, role (owner/admin/member/viewer), joined_at

### Lists
- id, board_id, title, position_order, created_at, updated_at

### Tasks
- id, list_id, title, description, position_order, assignee_id, priority, due_date, is_completed, created_by, created_at, updated_at

### Labels
- id, task_id, name, color

### Activity Log
- id, board_id, user_id, action_type, entity_type, entity_id, old_value, new_value, created_at

## Testing

Run tests:
```bash
pytest
```

Run with coverage:
```bash
pytest --cov=apps --cov-report=html
```

## Project Structure

```
task-collaboration-backend/
├── config/              # Django settings and configuration
├── apps/                # Django apps
│   ├── authentication/  # User auth and JWT
│   ├── boards/          # Board management
│   ├── lists/           # List management
│   ├── tasks/           # Task management
│   ├── activity/        # Activity logging
│   └── realtime/        # WebSocket consumers
├── core/                # Shared utilities
├── logs/                # Application logs
├── static/              # Static files
├── media/               # Media files
├── manage.py            # Django management script
└── requirements.txt     # Python dependencies
```

## Deployment

For production deployment:

1. Set `DEBUG=False` in `.env`
2. Set proper `ALLOWED_HOSTS`
3. Set `SECRET_KEY` to a strong random value
4. Use `gunicorn` as WSGI server
5. Use `uvicorn` as ASGI server (for WebSockets)
6. Configure `nginx` as reverse proxy
7. Use Redis for channel layer (for WebSocket scaling)

## Security Notes

- All endpoints require authentication except register/login
- JWT tokens expire after 60 minutes (configurable)
- Passwords are hashed using Django's default password hasher
- CORS is configured for frontend domain
- SQL injection prevented by Django ORM

## License

MIT
