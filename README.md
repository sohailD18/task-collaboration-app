# Real-Time Task Collaboration Platform

A full-stack real-time task collaboration platform (Trello/Notion hybrid) built with Django + React.

## 🚀 Features

- ✅ User Authentication (JWT)
- ✅ Real-time Updates (WebSocket)
- ✅ Drag & Drop Tasks
- ✅ Board Management
- ✅ List & Task CRUD
- ✅ Task Assignment
- ✅ Activity Tracking
- ✅ Search & Filtering
- ✅ Production Ready

## 🛠️ Tech Stack

### Backend
- **Framework**: Django 5.0 + Django REST Framework
- **Database**: MySQL 8.0
- **Real-time**: Django Channels (WebSocket)
- **Authentication**: JWT (Simple JWT)
- **API Docs**: drf-spectacular (OpenAPI 3.0)

### Frontend
- **Framework**: React 18 + Vite
- **State**: React Context + Zustand
- **Routing**: React Router v6
- **Data Fetching**: TanStack Query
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
│   │   ├── activity/              # Activity logs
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

## 📊 Database Schema

- **users** - User accounts
- **boards** - Project boards
- **board_members** - Board membership
- **lists** - Board lists/columns
- **tasks** - Task cards
- **labels** - Task labels
- **activity_log** - Activity tracking

## 🔐 API Endpoints

### Authentication
```
POST   /api/auth/register/     - Register user
POST   /api/auth/login/        - Login
GET    /api/auth/profile/      - Get profile
```

### Boards
```
GET    /api/boards/            - List boards
POST   /api/boards/            - Create board
GET    /api/boards/{id}/       - Get board
PUT    /api/boards/{id}/       - Update board
DELETE /api/boards/{id}/       - Delete board
```

### Lists
```
GET    /api/lists/board/{id}/  - Get board lists
POST   /api/lists/board/{id}/  - Create list
PUT    /api/lists/{id}/        - Update list
DELETE /api/lists/{id}/        - Delete list
POST   /api/lists/reorder/     - Reorder lists
```

### Tasks
```
GET    /api/tasks/list/{id}/   - Get list tasks
POST   /api/tasks/list/{id}/   - Create task
PUT    /api/tasks/{id}/        - Update task
DELETE /api/tasks/{id}/        - Delete task
POST   /api/tasks/move/        - Move task
GET    /api/tasks/search/      - Search tasks
```

### WebSocket
```
ws://localhost:8000/ws/boards/{id}/  - Board updates
```

## 🧪 Testing

### Backend Tests
```bash
cd task-collaboration-backend
pytest
```

### Frontend Tests
```bash
cd task-collaboration-frontend
npm test
```

## 🚢 Deployment

### Backend (Production)

1. Set environment variables:
   - `DEBUG=False`
   - `SECRET_KEY` - Strong random value
   - `ALLOWED_HOSTS` - Your domain
   - Database credentials

2. Run with Gunicorn + Uvicorn:
   ```bash
   gunicorn config.asgi:application -k uvicorn.workers.UvicornWorker --bind 0.0.0.0:8000
   ```

3. Use Nginx as reverse proxy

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
CORS_ALLOWED_ORIGINS=http://localhost:5173
```

### Frontend (.env)
```env
VITE_API_URL=http://localhost:8000/api
VITE_WS_URL=ws://localhost:8000/ws
```

## 📝 Demo Credentials

After setting up, create your own account or use the superuser account.

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Commit your changes
4. Push to the branch
5. Open a Pull Request

## 📄 License

MIT License - see LICENSE file for details

## 👥 Authors

- Built for Full Stack Engineer Interview Assignment

## 🙏 Acknowledgments

- Django REST Framework
- React + Vite
- dnd-kit
- Tailwind CSS
