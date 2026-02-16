import { useState, useEffect } from 'react';
import { BarChart3, Users, CheckCircle, Clock, AlertCircle, TrendingUp } from 'lucide-react';
import { analyticsAPI } from '../../services/api';
import AnalyticsSkeleton from '../skeletons/AnalyticsSkeleton';

const StatCard = ({ title, value, icon: Icon, color }) => (
  <div className="bg-white dark:bg-gray-800 rounded-xl p-6 shadow-md">
    <div className="flex items-center justify-between">
      <div>
        <p className="text-sm font-medium text-gray-600 dark:text-gray-400">{title}</p>
        <p className="text-3xl font-bold text-gray-900 dark:text-white mt-2">{value}</p>
      </div>
      <div className={`p-3 rounded-lg ${color}`}>
        <Icon className="w-6 h-6 text-white" />
      </div>
    </div>
  </div>
);

const ProgressBar = ({ value, max, label }) => {
  const percentage = max > 0 ? Math.round((value / max) * 100) : 0;
  return (
    <div>
      <div className="flex justify-between mb-1">
        <span className="text-sm font-medium text-gray-700 dark:text-gray-300">{label}</span>
        <span className="text-sm font-medium text-gray-700 dark:text-gray-300">{percentage}%</span>
      </div>
      <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2.5">
        <div
          className="bg-indigo-600 h-2.5 rounded-full transition-all duration-300"
          style={{ width: `${percentage}%` }}
        ></div>
      </div>
    </div>
  );
};

const PriorityBar = ({ priority, count, total }) => {
  const percentage = total > 0 ? Math.round((count / total) * 100) : 0;
  const colors = {
    low: 'bg-green-500',
    medium: 'bg-blue-500',
    high: 'bg-orange-500',
    urgent: 'bg-red-500',
  };

  return (
    <div className="flex items-center gap-3">
      <span className="text-sm font-medium text-gray-700 dark:text-gray-300 w-20 capitalize">{priority}</span>
      <div className="flex-1 bg-gray-200 dark:bg-gray-700 rounded-full h-3">
        <div
          className={`${colors[priority]} h-3 rounded-full transition-all duration-300`}
          style={{ width: `${percentage}%` }}
        ></div>
      </div>
      <span className="text-sm font-medium text-gray-700 dark:text-gray-300 w-8 text-right">{count}</span>
    </div>
  );
};

export default function AnalyticsDashboard({ boardId }) {
  const [analytics, setAnalytics] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchAnalytics();
  }, [boardId]);

  const fetchAnalytics = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await analyticsAPI.getBoardAnalytics(boardId);
      setAnalytics(response.data);
    } catch (err) {
      console.error('Failed to fetch analytics:', err);
      setError('Failed to load analytics data');
    } finally {
      setIsLoading(false);
    }
  };

  if (isLoading) {
    return <AnalyticsSkeleton />;
  }

  if (error) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-red-500">{error}</div>
      </div>
    );
  }

  if (!analytics) {
    return null;
  }

  const { tasks, members, lists, comments } = analytics;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
            <BarChart3 className="w-6 h-6" />
            Analytics Dashboard
          </h2>
          <p className="text-gray-600 dark:text-gray-400 mt-1">{analytics.board.title}</p>
        </div>
      </div>

      {/* Task Statistics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Total Tasks"
          value={tasks.total}
          icon={CheckCircle}
          color="bg-indigo-500"
        />
        <StatCard
          title="Completed"
          value={tasks.completed}
          icon={CheckCircle}
          color="bg-green-500"
        />
        <StatCard
          title="Pending"
          value={tasks.pending}
          icon={Clock}
          color="bg-yellow-500"
        />
        <StatCard
          title="Overdue"
          value={tasks.overdue}
          icon={AlertCircle}
          color="bg-red-500"
        />
      </div>

      {/* Completion Rate & Priority Distribution */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Task Completion Rate */}
        <div className="bg-white dark:bg-gray-800 rounded-xl p-6 shadow-md">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
            <TrendingUp className="w-5 h-5" />
            Task Completion Rate
          </h3>
          <div className="mb-4">
            <div className="flex justify-between mb-2">
              <span className="text-sm text-gray-600 dark:text-gray-400">Overall Progress</span>
              <span className="text-2xl font-bold text-indigo-600 dark:text-indigo-400">
                {tasks.completion_rate}%
              </span>
            </div>
            <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-4">
              <div
                className="bg-indigo-600 h-4 rounded-full transition-all duration-300"
                style={{ width: `${tasks.completion_rate}%` }}
              ></div>
            </div>
          </div>
          <div className="space-y-3">
            <ProgressBar value={tasks.completed} max={tasks.total} label="Completed" />
            <ProgressBar value={tasks.pending} max={tasks.total} label="Pending" />
          </div>
        </div>

        {/* Tasks by Priority */}
        <div className="bg-white dark:bg-gray-800 rounded-xl p-6 shadow-md">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
            Tasks by Priority
          </h3>
          <div className="space-y-3">
            {tasks.by_priority.map((item) => (
              <PriorityBar
                key={item.priority}
                priority={item.priority}
                count={item.count}
                total={tasks.total}
              />
            ))}
          </div>
        </div>
      </div>

      {/* Member Productivity */}
      <div className="bg-white dark:bg-gray-800 rounded-xl p-6 shadow-md">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
          <Users className="w-5 h-5" />
          Member Productivity
        </h3>
        {members.length === 0 ? (
          <p className="text-gray-500 dark:text-gray-400 text-center py-4">No members with assigned tasks</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b dark:border-gray-700">
                  <th className="text-left py-3 px-4 text-sm font-medium text-gray-700 dark:text-gray-300">Member</th>
                  <th className="text-center py-3 px-4 text-sm font-medium text-gray-700 dark:text-gray-300">Assigned</th>
                  <th className="text-center py-3 px-4 text-sm font-medium text-gray-700 dark:text-gray-300">Completed</th>
                  <th className="text-center py-3 px-4 text-sm font-medium text-gray-700 dark:text-gray-300">Rate</th>
                </tr>
              </thead>
              <tbody>
                {members.map((member) => (
                  <tr key={member.user_id} className="border-b dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700">
                    <td className="py-3 px-4">
                      <div>
                        <p className="font-medium text-gray-900 dark:text-white">{member.full_name}</p>
                        <p className="text-xs text-gray-500 dark:text-gray-400">{member.email}</p>
                      </div>
                    </td>
                    <td className="text-center py-3 px-4">
                      <span className="px-2 py-1 bg-blue-100 dark:bg-blue-900 text-blue-700 dark:text-blue-300 rounded-full text-sm">
                        {member.total_assigned}
                      </span>
                    </td>
                    <td className="text-center py-3 px-4">
                      <span className="px-2 py-1 bg-green-100 dark:bg-green-900 text-green-700 dark:text-green-300 rounded-full text-sm">
                        {member.completed_assigned}
                      </span>
                    </td>
                    <td className="text-center py-3 px-4">
                      <span className={`px-2 py-1 rounded-full text-sm ${
                        member.completion_rate >= 70
                          ? 'bg-green-100 dark:bg-green-900 text-green-700 dark:text-green-300'
                          : member.completion_rate >= 40
                          ? 'bg-yellow-100 dark:bg-yellow-900 text-yellow-700 dark:text-yellow-300'
                          : 'bg-red-100 dark:bg-red-900 text-red-700 dark:text-red-300'
                      }`}>
                        {member.completion_rate}%
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* List Statistics */}
      {lists.length > 0 && (
        <div className="bg-white dark:bg-gray-800 rounded-xl p-6 shadow-md">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
            List Performance
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {lists.map((list) => (
              <div key={list.id} className="border dark:border-gray-700 rounded-lg p-4">
                <h4 className="font-medium text-gray-900 dark:text-white mb-2">{list.title}</h4>
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600 dark:text-gray-400">Tasks</span>
                    <span className="font-medium text-gray-900 dark:text-white">{list.total_tasks}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600 dark:text-gray-400">Completed</span>
                    <span className="font-medium text-green-600 dark:text-green-400">{list.completed_tasks}</span>
                  </div>
                  <ProgressBar value={list.completed_tasks} max={list.total_tasks} label="Progress" />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Comments Activity */}
      {comments.most_active_members && comments.most_active_members.length > 0 && (
        <div className="bg-white dark:bg-gray-800 rounded-xl p-6 shadow-md">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
            Most Active Members (Comments)
          </h3>
          <div className="space-y-3">
            {comments.most_active_members.map((member, index) => (
              <div key={member.user_id} className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
                <div className="flex items-center gap-3">
                  <span className="text-lg font-bold text-indigo-600 dark:text-indigo-400">#{index + 1}</span>
                  <div>
                    <p className="font-medium text-gray-900 dark:text-white">{member.full_name}</p>
                    <p className="text-xs text-gray-500 dark:text-gray-400">{member.email}</p>
                  </div>
                </div>
                <span className="px-3 py-1 bg-indigo-100 dark:bg-indigo-900 text-indigo-700 dark:text-indigo-300 rounded-full text-sm font-medium">
                  {member.comment_count} comments
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
