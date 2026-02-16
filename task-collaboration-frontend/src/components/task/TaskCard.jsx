import { CheckCircle2, Circle, AlertCircle, Clock, User, GripVertical } from 'lucide-react';
import LabelBadge from '../labels/LabelBadge';

const priorityColors = {
  low: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400',
  medium: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400',
  high: 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400',
  urgent: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400',
};

export default function TaskCard({ task, onClick, dragHandleProps }) {
  const priorityIcon = {
    low: <Circle className="w-4 h-4" />,
    medium: <Clock className="w-4 h-4" />,
    high: <AlertCircle className="w-4 h-4" />,
    urgent: <AlertCircle className="w-4 h-4" />,
  };

  return (
    <div
      onClick={onClick}
      className="bg-white dark:bg-gray-700 rounded-lg p-3 shadow-sm hover:shadow-md transition cursor-pointer border border-gray-200 dark:border-gray-600 hover:border-indigo-300 dark:hover:border-indigo-500 hover:ring-2 hover:ring-indigo-100 dark:hover:ring-indigo-900"
    >
      <div className="flex items-start justify-between gap-2 mb-2">
        <div className="flex items-start gap-2 flex-1">
          {dragHandleProps && (
            <div
              {...dragHandleProps}
              onClick={(e) => e.stopPropagation()}
              className="cursor-grab active:cursor-grabbing text-gray-400 dark:text-gray-500 hover:text-indigo-500 dark:hover:text-indigo-400 hover:bg-gray-100 dark:hover:bg-gray-600 rounded p-1 -ml-1 -mt-1 transition-all"
              title="Drag to move"
            >
              <GripVertical className="w-4 h-4" />
            </div>
          )}
          <h4 className="font-medium text-gray-900 dark:text-white flex-1 select-none">{task.title}</h4>
        </div>
        {task.is_completed && (
          <CheckCircle2 className="w-5 h-5 text-green-600 dark:text-green-400 flex-shrink-0" />
        )}
      </div>

      {task.description && (
        <p className="text-sm text-gray-600 dark:text-gray-400 line-clamp-2 mb-2">{task.description}</p>
      )}

      {/* Labels */}
      {task.labels && task.labels.length > 0 && (
        <div className="flex flex-wrap gap-1.5 mb-2">
          {task.labels.map((label) => (
            <LabelBadge key={label.id} label={label} size="sm" />
          ))}
        </div>
      )}

      <div className="flex items-center justify-between text-xs">
        <span className={`px-2 py-1 rounded-full ${priorityColors[task.priority]}`}>
          {task.priority}
        </span>

        {task.assignee && (
          <div className="flex items-center gap-1 text-gray-600 dark:text-gray-400" title={`Assigned to ${task.assignee.full_name || task.assignee.username}`}>
            <User className="w-3 h-3" />
            <span className="truncate max-w-20">{task.assignee.full_name || task.assignee.username}</span>
          </div>
        )}
      </div>

      {task.due_date && (
        <div className="mt-2 text-xs text-gray-500 dark:text-gray-400">
          Due: {new Date(task.due_date).toLocaleDateString()}
        </div>
      )}
    </div>
  );
}
