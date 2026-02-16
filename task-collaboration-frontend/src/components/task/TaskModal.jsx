import { useState, useEffect } from 'react';
import { X, Save, Trash2, UserPlus, UserMinus, Tag, Paperclip, Link2 } from 'lucide-react';
import { tasksAPI, boardsAPI } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import LabelSelector from '../labels/LabelSelector';
import CommentsSection from '../comments/CommentsSection';
import AttachmentsSection from '../attachments/AttachmentsSection';
import TaskDependencies from '../dependencies/TaskDependencies';
import { confirmDelete, showSuccess, showError } from '../../utils/toast';

export default function TaskModal({ task, boardId, onClose, onRefresh }) {
  const { user: currentUser } = useAuth();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState('medium');
  const [dueDate, setDueDate] = useState('');
  const [isCompleted, setIsCompleted] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [members, setMembers] = useState([]);
  const [showMembers, setShowMembers] = useState(false);
  const [labels, setLabels] = useState([]);
  const [activeTab, setActiveTab] = useState('details'); // 'details', 'comments', or 'attachments'
  const [currentTask, setCurrentTask] = useState(task); // Track current task state

  useEffect(() => {
    if (task) {
      setCurrentTask(task);
      setTitle(task.title || '');
      setDescription(task.description || '');
      setPriority(task.priority || 'medium');
      setDueDate(task.due_date?.split('T')[0] || '');
      setIsCompleted(task.is_completed || false);
      setLabels(task.labels || []);
    }
    fetchMembers();
  }, [task]);

  const fetchMembers = async () => {
    try {
      const response = await boardsAPI.getMembers(boardId);
      setMembers(response.data.results || response.data);
    } catch (error) {
      console.error('Failed to fetch members:', error);
    }
  };

  const handleSave = async () => {
    if (!task) return;
    setIsLoading(true);
    try {
      const response = await tasksAPI.update(task.id, {
        title,
        description,
        priority,
        due_date: dueDate || null,
        is_completed: isCompleted,
        labels_data: labels,
      });
      showSuccess('Task updated successfully');
      // Update local task state with response data
      setCurrentTask(response.data);
      onRefresh();
      onClose();
    } catch (error) {
      showError(error, 'Failed to update task');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!task) return;
    const confirmed = await confirmDelete(task.title, {
      text: 'This action cannot be undone.',
    });
    if (confirmed) {
      setIsLoading(true);
      try {
        await tasksAPI.delete(task.id);
        showSuccess('Task deleted successfully');
        onRefresh();
        onClose();
      } catch (error) {
        showError(error, 'Failed to delete task');
      } finally {
        setIsLoading(false);
      }
    }
  };

  const handleAssign = async (userId) => {
    if (!task) return;
    try {
      const response = await tasksAPI.assign(task.id, userId);
      showSuccess('Task assigned successfully');
      // Update local task state with response data
      setCurrentTask(response.data);
      onRefresh();
      // Don't close the modal - let user continue editing
    } catch (error) {
      showError(error, 'Failed to assign task');
    }
  };

  const handleUnassign = async () => {
    if (!task) return;
    try {
      const response = await tasksAPI.unassign(task.id);
      showSuccess('Task unassigned successfully');
      // Update local task state with response data
      setCurrentTask(response.data);
      onRefresh();
      // Don't close the modal - let user continue editing
    } catch (error) {
      showError(error, 'Failed to unassign task');
    }
  };

  const handleAddLabel = async (labelData) => {
    if (!task) return;
    try {
      const response = await tasksAPI.createLabel(task.id, labelData);
      setLabels([...labels, response.data]);
    } catch (error) {
      showError(error, 'Failed to add label');
    }
  };

  const handleDeleteLabel = async (labelToDelete) => {
    if (!task) return;
    try {
      await tasksAPI.deleteLabel(labelToDelete.id);
      setLabels(labels.filter((l) => l.id !== labelToDelete.id));
    } catch (error) {
      showError(error, 'Failed to delete label');
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-xl max-w-3xl w-full mx-4 max-h-[90vh] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b dark:border-gray-700">
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Task Details</h2>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition"
          >
            <X className="w-5 h-5 text-gray-600 dark:text-gray-400" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex border-b dark:border-gray-700">
          <button
            onClick={() => setActiveTab('details')}
            className={`flex-1 px-6 py-3 text-sm font-medium transition ${
              activeTab === 'details'
                ? 'text-indigo-600 border-b-2 border-indigo-600'
                : 'text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200'
            }`}
          >
            Details
          </button>
          <button
            onClick={() => setActiveTab('comments')}
            className={`flex-1 px-6 py-3 text-sm font-medium transition ${
              activeTab === 'comments'
                ? 'text-indigo-600 border-b-2 border-indigo-600'
                : 'text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200'
            }`}
          >
            Comments
          </button>
          <button
            onClick={() => setActiveTab('attachments')}
            className={`flex-1 px-6 py-3 text-sm font-medium transition flex items-center justify-center gap-2 ${
              activeTab === 'attachments'
                ? 'text-indigo-600 border-b-2 border-indigo-600'
                : 'text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200'
            }`}
          >
            <Paperclip className="w-4 h-4" />
            Attachments
            {task?.attachment_count > 0 && (
              <span className="bg-indigo-100 dark:bg-indigo-900 text-indigo-600 dark:text-indigo-300 text-xs px-2 py-0.5 rounded-full">
                {task.attachment_count}
              </span>
            )}
          </button>
          <button
            onClick={() => setActiveTab('dependencies')}
            className={`flex-1 px-6 py-3 text-sm font-medium transition flex items-center justify-center gap-2 ${
              activeTab === 'dependencies'
                ? 'text-indigo-600 border-b-2 border-indigo-600'
                : 'text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200'
            }`}
          >
            <Link2 className="w-4 h-4" />
            Dependencies
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto">
          {activeTab === 'details' ? (
            <div className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Title
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Description
                </label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  rows={4}
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none resize-none"
                />
              </div>

              {/* Labels */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 flex items-center gap-2">
                  <Tag className="w-4 h-4" />
                  Labels
                </label>
                <LabelSelector
                  labels={labels}
                  onAdd={handleAddLabel}
                  onDelete={handleDeleteLabel}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Priority
                  </label>
                  <select
                    value={priority}
                    onChange={(e) => setPriority(e.target.value)}
                    className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none"
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                    <option value="urgent">Urgent</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Due Date
                  </label>
                  <input
                    type="date"
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none"
                  />
                </div>
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="isCompleted"
                  checked={isCompleted}
                  onChange={(e) => setIsCompleted(e.target.checked)}
                  className="w-4 h-4 text-indigo-600 border-gray-300 dark:border-gray-600 rounded focus:ring-indigo-500"
                />
                <label htmlFor="isCompleted" className="text-sm font-medium text-gray-700 dark:text-gray-300">
                  Mark as completed
                </label>
              </div>

              {/* Assignee */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Assignee
                </label>
                {currentTask?.assignee ? (
                  <div className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
                    <span className="text-gray-900 dark:text-white">{currentTask.assignee.full_name || currentTask.assignee.username}</span>
                    <button
                      onClick={handleUnassign}
                      className="text-red-600 hover:text-red-700 p-1"
                      title="Unassign"
                    >
                      <UserMinus className="w-4 h-4" />
                    </button>
                  </div>
                ) : (
                  <div className="relative">
                    <button
                      onClick={() => setShowMembers(!showMembers)}
                      className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded-lg hover:bg-gray-50 dark:hover:bg-gray-600 transition flex items-center justify-between"
                    >
                      <span className="text-gray-600 dark:text-gray-300">Assign to...</span>
                      <UserPlus className="w-4 h-4 text-gray-600 dark:text-gray-300" />
                    </button>
                    {showMembers && (
                      <div className="absolute top-full left-0 right-0 mt-1 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg shadow-lg z-10 max-h-40 overflow-y-auto">
                        {members.map((member) => (
                          <button
                            key={member.id}
                            onClick={() => {
                              handleAssign(member.user_id);
                              setShowMembers(false);
                            }}
                            className="w-full px-4 py-2 text-left hover:bg-gray-50 dark:hover:bg-gray-600 dark:text-white transition"
                          >
                            {member.full_name || member.email}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          ) : activeTab === 'comments' ? (
            <div className="p-6">
              <CommentsSection task={currentTask} currentUser={currentUser} />
            </div>
          ) : activeTab === 'attachments' ? (
            <div className="p-6">
              <AttachmentsSection task={currentTask} currentUser={currentUser} />
            </div>
          ) : (
            <div className="p-6">
              <TaskDependencies task={currentTask} boardId={boardId} />
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between p-6 border-t dark:border-gray-700 bg-gray-50 dark:bg-gray-900">
          <button
            onClick={handleDelete}
            className="text-red-600 hover:text-red-700 flex items-center gap-2"
          >
            <Trash2 className="w-4 h-4" />
            Delete
          </button>
          <div className="flex gap-3">
            <button
              onClick={onClose}
              className="px-4 py-2 border border-gray-300 dark:border-gray-600 dark:bg-gray-800 dark:text-white rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition"
            >
              Cancel
            </button>
            <button
              onClick={handleSave}
              disabled={isLoading}
              className="px-6 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition flex items-center gap-2 disabled:opacity-50"
            >
              <Save className="w-4 h-4" />
              Save
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
