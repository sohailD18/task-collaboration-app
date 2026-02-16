import { useEffect, useState, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { DndContext, closestCorners, PointerSensor, useSensor, useSensors } from '@dnd-kit/core';
import { SortableContext, arrayMove } from '@dnd-kit/sortable';
import { boardsAPI, listsAPI, tasksAPI } from '../services/api';
import { useRealtime } from '../context/RealtimeContext';
import { ArrowLeft, Plus, Settings, Users, BarChart3, X } from 'lucide-react';
import ListColumn from '../components/list/ListColumn';
import TaskModal from '../components/task/TaskModal';
import BoardSettingsModal from '../components/board/BoardSettingsModal';
import AnalyticsDashboard from '../components/analytics/AnalyticsDashboard';
import ThemeToggle from '../components/common/ThemeToggle';
import ListColumnSkeleton from '../components/skeletons/ListColumnSkeleton';
import { showSuccess, showError } from '../utils/toast';

export default function BoardPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { joinBoard, leaveBoard, subscribe } = useRealtime();

  const [board, setBoard] = useState(null);
  const [lists, setLists] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showCreateList, setShowCreateList] = useState(false);
  const [showTaskModal, setShowTaskModal] = useState(false);
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [showAnalyticsModal, setShowAnalyticsModal] = useState(false);
  const [settingsDefaultTab, setSettingsDefaultTab] = useState('settings');
  const [selectedTask, setSelectedTask] = useState(null);
  const [newListTitle, setNewListTitle] = useState('');

  // Fetch board data
  const fetchBoardData = useCallback(async () => {
    try {
      const [boardRes, listsRes] = await Promise.all([
        boardsAPI.get(id),
        listsAPI.getByBoard(id),
      ]);

      setBoard(boardRes.data);

      const listsData = listsRes.data.results || listsRes.data;
      setLists(listsData);

      // Fetch tasks for all lists
      const tasksPromises = listsData.map((list) => tasksAPI.getByList(list.id));
      const tasksResponses = await Promise.all(tasksPromises);
      const allTasks = tasksResponses.flatMap((res) => res.data.results || res.data);
      setTasks(allTasks);
    } catch (error) {
      showError(error, 'Failed to fetch board data');
      navigate('/dashboard');
    } finally {
      setIsLoading(false);
    }
  }, [id, navigate]);

  useEffect(() => {
    fetchBoardData();
    joinBoard(id);

    // Subscribe to real-time updates
    const unsubscribeTaskCreated = subscribe('task.created', handleTaskCreated);
    const unsubscribeTaskUpdated = subscribe('task.updated', handleTaskUpdated);
    const unsubscribeTaskDeleted = subscribe('task.deleted', handleTaskDeleted);
    const unsubscribeListCreated = subscribe('list.created', handleListCreated);
    const unsubscribeListDeleted = subscribe('list.deleted', handleListDeleted);

    return () => {
      leaveBoard();
      unsubscribeTaskCreated();
      unsubscribeTaskUpdated();
      unsubscribeTaskDeleted();
      unsubscribeListCreated();
      unsubscribeListDeleted();
    };
  }, [id, joinBoard, leaveBoard, subscribe]);

  // Real-time event handlers
  const handleTaskCreated = (data) => {
    if (data.payload?.task) {
      setTasks((prev) => [...prev, data.payload.task]);
    }
  };

  const handleTaskUpdated = (data) => {
    if (data.payload?.task) {
      setTasks((prev) =>
        prev.map((task) =>
          task.id === data.payload.task.id ? data.payload.task : task
        )
      );
    }
  };

  const handleTaskDeleted = (data) => {
    if (data.payload?.task_id) {
      setTasks((prev) => prev.filter((task) => task.id !== data.payload.task_id));
    }
  };

  const handleListCreated = (data) => {
    if (data.payload?.list) {
      setLists((prev) => [...prev, data.payload.list]);
    }
  };

  const handleListDeleted = (data) => {
    if (data.payload?.list_id) {
      setLists((prev) => prev.filter((list) => list.id !== data.payload.list_id));
      setTasks((prev) => prev.filter((task) => task.list !== data.payload.list_id));
    }
  };

  // Create list
  const handleCreateList = async (e) => {
    e.preventDefault();
    try {
      await listsAPI.create({ board_id: id, title: newListTitle });
      showSuccess('List created successfully');
      setNewListTitle('');
      setShowCreateList(false);
      fetchBoardData();
    } catch (error) {
      showError(error, 'Failed to create list');
    }
  };

  // Configure sensors for smoother dragging
  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8, // Only start dragging after moving 8px (prevents accidental drags)
      },
    })
  );

  // Drag and drop handlers
  const handleDragEnd = async (event) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    const activeTask = tasks.find((t) => t.id === active.id);
    if (!activeTask) return;

    const overList = lists.find((l) => l.id === over.id);
    if (!overList) return;

    try {
      // Optimistic update
      setTasks((prev) =>
        prev.map((task) =>
          task.id === activeTask.id
            ? { ...task, list: overList.id }
            : task
        )
      );

      // API call
      await tasksAPI.move({
        task_id: activeTask.id,
        new_list_id: overList.id,
        new_position_order: 0,
      });

      fetchBoardData();
    } catch (error) {
      showError(error, 'Failed to move task');
      fetchBoardData();
    }
  };

  // Handle task click
  const handleTaskClick = (task) => {
    setSelectedTask(task);
    setShowTaskModal(true);
  };

  // Get tasks for a list
  const getListTasks = (listId) => {
    return tasks.filter((task) => task.list === listId);
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-100 dark:bg-gray-900">
        {/* Skeleton Header */}
        <div className="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700">
          <div className="px-6 py-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="w-9 h-9 bg-gray-200 dark:bg-gray-700 rounded-lg animate-pulse"></div>
                <div>
                  <div className="h-7 bg-gray-200 dark:bg-gray-700 rounded w-48 mb-2 animate-pulse"></div>
                  <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-64 animate-pulse"></div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-9 h-9 bg-gray-200 dark:bg-gray-700 rounded-lg animate-pulse"></div>
                <div className="w-9 h-9 bg-gray-200 dark:bg-gray-700 rounded-lg animate-pulse"></div>
                <div className="w-9 h-9 bg-gray-200 dark:bg-gray-700 rounded-lg animate-pulse"></div>
              </div>
            </div>
          </div>
        </div>

        {/* Skeleton Lists */}
        <div className="flex gap-6 p-6 overflow-x-auto h-[calc(100vh-120px)]">
          <ListColumnSkeleton />
          <ListColumnSkeleton />
          <ListColumnSkeleton />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-100 dark:bg-gray-900">
      {/* Board Header */}
      <header className="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700">
        <div className="px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <button
                onClick={() => navigate('/dashboard')}
                className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition"
              >
                <ArrowLeft className="w-5 h-5 text-gray-600 dark:text-gray-400" />
              </button>
              <div>
                <h1 className="text-2xl font-bold text-gray-900 dark:text-white">{board?.title}</h1>
                {board?.description && (
                  <p className="text-sm text-gray-600 dark:text-gray-400">{board.description}</p>
                )}
              </div>
            </div>
            <div className="flex items-center gap-2">
              <ThemeToggle />
              <button
                onClick={() => setShowAnalyticsModal(true)}
                className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition"
                title="Analytics Dashboard"
              >
                <BarChart3 className="w-5 h-5 text-gray-600 dark:text-gray-400" />
              </button>
              <button
                onClick={() => {
                  setSettingsDefaultTab('members');
                  setShowSettingsModal(true);
                }}
                className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition"
                title="Board Members"
              >
                <Users className="w-5 h-5 text-gray-600 dark:text-gray-400" />
              </button>
              <button
                onClick={() => {
                  setSettingsDefaultTab('settings');
                  setShowSettingsModal(true);
                }}
                className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition"
                title="Board Settings"
              >
                <Settings className="w-5 h-5 text-gray-600 dark:text-gray-400" />
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Board Content */}
      <DndContext
        sensors={sensors}
        collisionDetection={closestCorners}
        onDragEnd={handleDragEnd}
      >
        <div className="flex gap-6 p-6 overflow-x-auto h-[calc(100vh-120px)]">
          <SortableContext items={lists.map((l) => l.id)}>
            {lists.map((list) => (
              <ListColumn
                key={list.id}
                list={list}
                tasks={getListTasks(list.id)}
                onTaskClick={handleTaskClick}
                onRefresh={fetchBoardData}
              />
            ))}
          </SortableContext>

          {/* Add List Button */}
          {!showCreateList ? (
            <button
              onClick={() => setShowCreateList(true)}
              className="flex-shrink-0 w-72 bg-gray-200 dark:bg-gray-700 hover:bg-gray-300 dark:hover:bg-gray-600 rounded-xl p-4 transition"
            >
              <div className="flex items-center gap-2 text-gray-600 dark:text-gray-300">
                <Plus className="w-5 h-5" />
                <span>Add List</span>
              </div>
            </button>
          ) : (
            <div className="flex-shrink-0 w-72 bg-gray-200 dark:bg-gray-700 rounded-xl p-4">
              <form onSubmit={handleCreateList}>
                <input
                  type="text"
                  value={newListTitle}
                  onChange={(e) => setNewListTitle(e.target.value)}
                  placeholder="Enter list title..."
                  className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-600 focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none mb-3 bg-white dark:bg-gray-800 text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400"
                  autoFocus
                />
                <div className="flex gap-2">
                  <button
                    type="submit"
                    className="flex-1 bg-indigo-600 text-white py-2 rounded-lg hover:bg-indigo-700 transition"
                  >
                    Add List
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowCreateList(false);
                      setNewListTitle('');
                    }}
                    className="px-4 py-2 bg-gray-300 dark:bg-gray-600 text-gray-700 dark:text-gray-200 rounded-lg hover:bg-gray-400 dark:hover:bg-gray-500 transition"
                  >
                    ✕
                  </button>
                </div>
              </form>
            </div>
          )}
        </div>
      </DndContext>

      {/* Task Modal */}
      {showTaskModal && (
        <TaskModal
          task={selectedTask}
          boardId={id}
          onClose={() => {
            setShowTaskModal(false);
            setSelectedTask(null);
          }}
          onRefresh={fetchBoardData}
        />
      )}

      {/* Board Settings Modal */}
      {showSettingsModal && (
        <BoardSettingsModal
          board={board}
          boardId={id}
          defaultTab={settingsDefaultTab}
          onClose={() => setShowSettingsModal(false)}
          onRefresh={fetchBoardData}
        />
      )}

      {/* Analytics Modal */}
      {showAnalyticsModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-xl max-w-6xl w-full mx-4 max-h-[90vh] overflow-hidden flex flex-col">
            {/* Header */}
            <div className="flex items-center justify-between p-6 border-b dark:border-gray-700">
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Board Analytics</h2>
              <button
                onClick={() => setShowAnalyticsModal(false)}
                className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition"
              >
                <X className="w-5 h-5 text-gray-600 dark:text-gray-400" />
              </button>
            </div>

            {/* Content */}
            <div className="flex-1 overflow-y-auto p-6">
              <AnalyticsDashboard boardId={id} />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
