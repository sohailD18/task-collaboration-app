import { useState } from 'react';
import { useDroppable } from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import DraggableTask from '../drag-drop/DraggableTask';
import TaskCard from '../task/TaskCard';
import CreateTaskForm from '../task/CreateTaskForm';
import { MoreVertical, Trash2 } from 'lucide-react';
import { tasksAPI, listsAPI } from '../../services/api';
import { confirmDelete, showSuccess, showError } from '../../utils/toast';

export default function ListColumn({ list, tasks, onTaskClick, onRefresh }) {
  const [showCreateTask, setShowCreateTask] = useState(false);
  const [showMenu, setShowMenu] = useState(false);
  const { setNodeRef, isOver } = useDroppable({
    id: list.id,
  });

  const handleDeleteList = async () => {
    const confirmed = await confirmDelete(list.title, {
      text: 'This will also delete all tasks in this list.',
    });
    if (confirmed) {
      try {
        await listsAPI.delete(list.id);
        showSuccess('List deleted successfully');
        onRefresh();
      } catch (error) {
        showError(error, 'Failed to delete list');
      }
    }
    setShowMenu(false);
  };

  const handleTaskCreated = () => {
    setShowCreateTask(false);
    onRefresh();
  };

  return (
    <div className={`flex-shrink-0 w-72 bg-gray-100 dark:bg-gray-800 rounded-xl p-4 flex flex-col max-h-full transition-colors duration-200 ${
      isOver ? 'bg-indigo-100 dark:bg-indigo-900 ring-2 ring-indigo-400' : ''
    }`}>
      {/* List Header */}
      <div className="flex items-center justify-between mb-3">
        <h3 className="font-semibold text-gray-900 dark:text-white">{list.title}</h3>
        <div className="relative">
          <button
            onClick={() => setShowMenu(!showMenu)}
            className="p-1 hover:bg-gray-200 dark:hover:bg-gray-700 rounded transition"
          >
            <MoreVertical className="w-4 h-4 text-gray-600 dark:text-gray-400" />
          </button>
          {showMenu && (
            <div className="absolute right-0 top-8 bg-white dark:bg-gray-700 rounded-lg shadow-lg py-1 z-10 min-w-32 border border-gray-200 dark:border-gray-600">
              <button
                onClick={handleDeleteList}
                className="w-full px-4 py-2 text-left text-sm text-red-600 dark:text-red-400 hover:bg-gray-100 dark:hover:bg-gray-600 flex items-center gap-2"
              >
                <Trash2 className="w-4 h-4" />
                Delete List
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Tasks */}
      <div
        ref={setNodeRef}
        className={`flex-1 overflow-y-auto space-y-2 min-h-24 rounded-lg p-1 transition-all ${
          isOver ? 'bg-indigo-50 dark:bg-indigo-900/30' : ''
        }`}
      >
        <SortableContext items={tasks.map((t) => t.id)} strategy={verticalListSortingStrategy}>
          {tasks.map((task) => (
            <DraggableTask
              key={task.id}
              task={task}
              onClick={() => onTaskClick(task)}
            />
          ))}
        </SortableContext>
      </div>

      {/* Add Task */}
      {showCreateTask ? (
        <CreateTaskForm
          listId={list.id}
          onCancel={() => setShowCreateTask(false)}
          onCreated={handleTaskCreated}
        />
      ) : (
        <button
          onClick={() => setShowCreateTask(true)}
          className="mt-3 w-full py-2 text-gray-600 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-700 rounded-lg transition flex items-center justify-center gap-2"
        >
          <span className="text-lg">+</span>
          Add Task
        </button>
      )}
    </div>
  );
}
