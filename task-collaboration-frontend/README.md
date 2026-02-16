# Task Collaboration Platform - Frontend

Real-time task collaboration platform frontend (similar to Trello/Notion hybrid).

## Tech Stack

- **Framework**: React 18 with Vite
- **Routing**: React Router v6
- **State Management**: Zustand + React Context
- **Data Fetching**: TanStack Query (React Query)
- **Drag & Drop**: dnd-kit
- **HTTP Client**: Axios
- **Styling**: Tailwind CSS
- **Icons**: Lucide React

## Features

- ✅ User Authentication (Login/Register)
- ✅ Board Management
- ✅ Real-time Task Updates (WebSocket)
- ✅ Drag & Drop Tasks Between Lists
- ✅ Task Assignment
- ✅ Activity Tracking
- ✅ Search & Filter
- ✅ Responsive Design

## Prerequisites

- Node.js 18+
- npm or yarn

## Installation

1. **Clone the repository**
   ```bash
   cd task-collaboration-frontend
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Configure environment variables**
   ```bash
   cp .env.example .env
   ```

   Edit `.env` and configure:
   ```env
   VITE_API_URL=http://localhost:8000/api
   VITE_WS_URL=ws://localhost:8000/ws
   ```

4. **Start development server**
   ```bash
   npm run dev
   ```

5. **Open browser**
   ```
   http://localhost:5173
   ```

## Build for Production

```bash
npm run build
```

The built files will be in the `dist` directory.

## Project Structure

```
src/
├── components/          # React components
│   ├── common/         # Shared components
│   ├── auth/           # Authentication components
│   ├── board/          # Board components
│   ├── list/           # List components
│   ├── task/           # Task components
│   └── drag-drop/      # Drag & drop wrappers
├── context/            # React Context providers
│   ├── AuthContext.jsx
│   └── RealtimeContext.jsx
├── hooks/              # Custom React hooks
├── pages/              # Page components
│   ├── LoginPage.jsx
│   ├── RegisterPage.jsx
│   ├── DashboardPage.jsx
│   └── BoardPage.jsx
├── services/           # API & WebSocket services
│   ├── api.js
│   └── websocket.js
├── utils/              # Utility functions
├── main.jsx            # App entry point
└── index.css           # Global styles
```

## Components

### Authentication
- `LoginPage` - User login form
- `RegisterPage` - User registration form

### Dashboard
- `DashboardPage` - Board management with search

### Board
- `BoardPage` - Main board view with lists and tasks
- `ListColumn` - Individual list column
- `TaskCard` - Task card display
- `TaskModal` - Task detail/edit modal
- `CreateTaskForm` - Quick task creation form

### Drag & Drop
- `DraggableTask` - Wrapper for draggable tasks
- Uses `@dnd-kit/core` and `@dnd-kit/sortable`

## State Management

### AuthContext
Provides authentication state and methods:
- `user` - Current user object
- `isAuthenticated` - Authentication status
- `login(credentials)` - Login method
- `register(userData)` - Registration method
- `logout()` - Logout method

### RealtimeContext
Provides WebSocket connection:
- `isConnected` - Connection status
- `currentBoard` - Current board ID
- `joinBoard(boardId)` - Connect to board
- `leaveBoard()` - Disconnect from board
- `subscribe(event, callback)` - Listen for events
- `emit(data)` - Send data to server

## WebSocket Events

### Real-time Events
- `task.created` - New task created
- `task.updated` - Task details changed
- `task.deleted` - Task deleted
- `task.moved` - Task moved between lists
- `list.created` - New list created
- `list.deleted` - List deleted
- `connection` - Connection status

## API Integration

All API calls are made through the `api` service:
```javascript
import { boardsAPI, tasksAPI, listsAPI } from '@/services/api';

// Example
const boards = await boardsAPI.list();
const board = await boardsAPI.get(id);
```

## WebSocket Integration

WebSocket connection is managed through `wsManager`:
```javascript
import { useWebSocket } from '@/services/websocket';

const { connect, disconnect, on, off, send } = useWebSocket(boardId);
```

## Routing

Protected routes require authentication:
- `/dashboard` - Board list
- `/board/:id` - Board view

Public routes:
- `/login` - Login page
- `/register` - Registration page

## Deployment

### Vercel
```bash
npm run build
vercel --prod
```

### Netlify
```bash
npm run build
netlify deploy --prod --dir=dist
```

### Docker
```dockerfile
FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm install
COPY . .
RUN npm run build
CMD ["npm", "run", "preview"]
```

## License

MIT
