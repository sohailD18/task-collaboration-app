import { useState } from 'react';
import { tasksAPI } from '../../services/api';
import { showSuccess, showError } from '../../utils/toast';

export default function CreateTaskForm({ listId, onCancel, onCreated }) {
  const [title, setTitle] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!title.trim()) return;

    setIsSubmitting(true);
    try {
      await tasksAPI.create({
        list_id: listId,
        title: title.trim(),
      });
      showSuccess('Task created successfully');
      onCreated();
    } catch (error) {
      showError(error, 'Failed to create task');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <textarea
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        placeholder="Enter task title..."
        className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-600 focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none resize-none bg-white dark:bg-gray-700 text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400"
        rows="3"
        autoFocus
      />
      <div className="flex gap-2">
        <button
          type="submit"
          disabled={isSubmitting || !title.trim()}
          className="flex-1 bg-indigo-600 text-white py-2 rounded-lg hover:bg-indigo-700 transition disabled:opacity-50"
        >
          {isSubmitting ? 'Adding...' : 'Add Task'}
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="px-4 py-2 bg-gray-300 dark:bg-gray-600 text-gray-700 dark:text-gray-200 rounded-lg hover:bg-gray-400 dark:hover:bg-gray-500 transition"
        >
          ✕
        </button>
      </div>
    </form>
  );
}
