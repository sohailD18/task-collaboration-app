import { useEffect, useState } from 'react';
import { boardsAPI } from '../../services/api';
import {
  Plus,
  Trash2,
  Edit3,
  UserPlus,
  UserMinus,
  ArrowRight,
  CheckCircle,
  AlertCircle,
} from 'lucide-react';

const actionIcons = {
  board_created: { icon: Plus, color: 'text-green-600', bg: 'bg-green-100' },
  board_updated: { icon: Edit3, color: 'text-blue-600', bg: 'bg-blue-100' },
  board_deleted: { icon: Trash2, color: 'text-red-600', bg: 'bg-red-100' },
  member_added: { icon: UserPlus, color: 'text-indigo-600', bg: 'bg-indigo-100' },
  member_removed: { icon: UserMinus, color: 'text-red-600', bg: 'bg-red-100' },
  list_created: { icon: Plus, color: 'text-green-600', bg: 'bg-green-100' },
  list_updated: { icon: Edit3, color: 'text-blue-600', bg: 'bg-blue-100' },
  list_deleted: { icon: Trash2, color: 'text-red-600', bg: 'bg-red-100' },
  list_reordered: { icon: ArrowRight, color: 'text-purple-600', bg: 'bg-purple-100' },
  task_created: { icon: Plus, color: 'text-green-600', bg: 'bg-green-100' },
  task_updated: { icon: Edit3, color: 'text-blue-600', bg: 'bg-blue-100' },
  task_deleted: { icon: Trash2, color: 'text-red-600', bg: 'bg-red-100' },
  task_moved: { icon: ArrowRight, color: 'text-purple-600', bg: 'bg-purple-100' },
  task_assigned: { icon: CheckCircle, color: 'text-green-600', bg: 'bg-green-100' },
  task_unassigned: { icon: UserMinus, color: 'text-orange-600', bg: 'bg-orange-100' },
};

const actionMessages = {
  board_created: 'created board',
  board_updated: 'updated board',
  board_deleted: 'deleted board',
  member_added: 'added member to board',
  member_removed: 'removed member from board',
  list_created: 'created list',
  list_updated: 'updated list',
  list_deleted: 'deleted list',
  list_reordered: 'reordered lists',
  task_created: 'created task',
  task_updated: 'updated task',
  task_deleted: 'deleted task',
  task_moved: 'moved task',
  task_assigned: 'assigned task to',
  task_unassigned: 'unassigned task',
};

export default function ActivityFeed({ boardId, limit = 10 }) {
  const [activities, setActivities] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetchActivities();
  }, [boardId]);

  const fetchActivities = async () => {
    try {
      const response = await boardsAPI.getActivity(boardId);
      const data = response.data.results || response.data;
      setActivities(data.slice(0, limit));
    } catch (error) {
      console.error('Failed to fetch activities:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const formatTimeAgo = (dateString) => {
    const date = new Date(dateString);
    const now = new Date();
    const seconds = Math.floor((now - date) / 1000);

    if (seconds < 60) return 'just now';
    if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
    if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;
    if (seconds < 604800) return `${Math.floor(seconds / 86400)}d ago`;
    return date.toLocaleDateString();
  };

  const getActionDetails = (activity) => {
    const { action_type, new_value, old_value } = activity;
    let details = '';

    switch (action_type) {
      case 'task_created':
      case 'list_created':
      case 'board_created':
        details = new_value?.title || '';
        break;
      case 'task_updated':
        if (new_value?.is_completed && !old_value?.is_completed) {
          details = 'marked as completed';
        } else if (old_value?.is_completed && !new_value?.is_completed) {
          details = 'marked as incomplete';
        } else {
          details = new_value?.title || '';
        }
        break;
      case 'task_moved':
        details = `from position ${old_value?.position_order} to ${new_value?.position_order}`;
        break;
      case 'task_assigned':
        details = `user ID: ${new_value?.assignee_id}`;
        break;
      case 'task_unassigned':
        details = `was assigned to user ID: ${old_value?.assignee_id}`;
        break;
      default:
        details = new_value?.title || '';
    }

    return details;
  };

  if (isLoading) {
    return (
      <div className="space-y-3">
        {[...Array(5)].map((_, i) => (
          <div key={i} className="animate-pulse">
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 bg-gray-200 rounded-full flex-shrink-0"></div>
              <div className="flex-1">
                <div className="h-4 bg-gray-200 rounded w-3/4 mb-2"></div>
                <div className="h-3 bg-gray-200 rounded w-1/2"></div>
              </div>
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (activities.length === 0) {
    return (
      <div className="text-center py-8 text-gray-500">
        <p>No recent activity</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {activities.map((activity) => {
        const { icon: Icon, color, bg } = actionIcons[activity.action_type] || actionIcons.task_updated;
        const message = actionMessages[activity.action_type] || 'performed an action';
        const details = getActionDetails(activity);

        return (
          <div key={activity.id} className="flex items-start gap-3 p-3 hover:bg-gray-50 rounded-lg transition">
            <div className={`w-8 h-8 ${bg} rounded-full flex items-center justify-center flex-shrink-0`}>
              <Icon className={`w-4 h-4 ${color}`} />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm text-gray-900">
                <span className="font-medium">{activity.user?.email || 'Someone'}</span>{' '}
                <span className="text-gray-600">{message}</span>
                {details && <span className="text-gray-900 font-medium"> "{details}"</span>}
              </p>
              <p className="text-xs text-gray-500 mt-1">{formatTimeAgo(activity.created_at)}</p>
            </div>
          </div>
        );
      })}
    </div>
  );
}
