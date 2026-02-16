# 🚀 Quick Start Guide

## Setup in 5 Minutes

### 1. Backend Setup (2 minutes)

```bash
cd task-collaboration-backend

# Create migrations
python manage.py makemigrations tasks

# Apply migrations
python manage.py migrate

# Run server
python manage.py runserver
```

✅ Backend running on: `http://localhost:8000`

---

### 2. Frontend Setup (2 minutes)

```bash
cd task-collaboration-frontend

# Install dependencies
npm install

# Run dev server
npm run dev
```

✅ Frontend running on: `http://localhost:5173`

---

### 3. Test the App (1 minute)

1. Open `http://localhost:5173`
2. Click "Register"
3. Create account
4. Create first board
5. Add lists and tasks
6. Try the features! 🎉

---

## 🎯 Key Features to Test

### Labels/Tags
- Open any task
- Click "Add Label"
- Choose color and name
- See label on task card

### Comments
- Open task
- Click "Comments" tab
- Write comment
- Click "Send"

### Dark Mode
- Look for moon/sun icon
- Click to toggle
- Refresh page (should persist)

### Real-time Updates
- Open app in 2 browsers
- Create task in browser 1
- See it appear in browser 2 instantly!

---

## 📋 Feature Checklist

| Feature | Status | How to Test |
|---------|--------|-------------|
| Authentication | ✅ | Register/Login |
| Boards CRUD | ✅ | Create/Edit/Delete boards |
| Lists CRUD | ✅ | Add lists to board |
| Tasks CRUD | ✅ | Add tasks to lists |
| Drag & Drop | ✅ | Drag tasks between lists |
| Labels | ✅ | Add colored labels to tasks |
| Comments | ✅ | Comment on tasks |
| Real-time | ✅ | Open in 2 browsers |
| Dark Mode | ✅ | Toggle theme |
| Notifications | ✅ | See toast messages |
| Search | ✅ | Use search bar |
| Filters | ✅ | Filter by priority/date |
| Activity Feed | ✅ | See activity log |

---

## 🐛 Troubleshooting

### "Module not found" error
```bash
cd task-collaboration-frontend
npm install
```

### "Migration needed" error
```bash
cd task-collaboration-backend
python manage.py makemigrations
python manage.py migrate
```

### "CORS error"
- Make sure backend is running on port 8000
- Check `CORS_ALLOWED_ORIGINS` in Django settings

### "WebSocket not connecting"
- Check browser console (F12)
- Verify backend WebSocket URL
- Check Django channels configuration

---

## 📱 Helpful URLs

- Frontend: `http://localhost:5173`
- Backend API: `http://localhost:8000/api`
- Swagger Docs: `http://localhost:8000/api/schema/`
- Admin Panel: `http://localhost:8000/admin`

---

## 💡 Tips

1. **First Task**: Create a "Welcome" board to test features
2. **Labels**: Use different colors for priorities (Red=Urgent, Green=Low)
3. **Comments**: Use @mention to tag team members (future feature)
4. **Real-time**: Best for team collaboration
5. **Dark Mode**: Easy on eyes at night

---

## 🎓 Learning Resources

### React
- Official Docs: `https://react.dev`
- React Router: `https://reactrouter.com`

### Django
- Official Docs: `https://docs.djangoproject.com`
- DRF Docs: `https://www.django-rest-framework.org`

### Drag & Drop
- @dnd-kit Docs: `https://docs.dndkit.com`

---

**Enjoy your Task Collaboration App! 🎉**

For full details, see [FINAL_IMPLEMENTATION_REPORT.md](./FINAL_IMPLEMENTATION_REPORT.md)
