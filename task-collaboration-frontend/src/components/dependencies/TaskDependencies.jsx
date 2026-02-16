import { useState, useEffect } from 'react';
import { Link2, Trash2, Search, AlertCircle } from 'lucide-react';
import { tasksAPI } from '../../services/api';
import { showSuccess, showError, confirmDelete } from '../../utils/toast';

export default function TaskDependencies({ task, boardId }) {
  const [dependencies, setDependencies] = useState({ blocked_by: [], blocking: [] });
  const [isLoading, setIsLoading] = useState(false);
  const [showAdd, setShowAdd] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const [isAdding, setIsAdding] = useState(false);

  useEffect(() => {
    fetchDependencies();
  }, [task]);

  const fetchDependencies = async () => {
    if (!task) return;
    setIsLoading(true);
    try {
      const response = await tasksAPI.getDependencies(task.id);
      setDependencies(response.data);
    } catch (error) {
      console.error('Failed to fetch dependencies:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSearch = async (query) => {
    setSearchQuery(query);
    if (!query || query.length < 2) {
      setSearchResults([]);
      return;
    }

    setIsSearching(true);
    try {
      const response = await tasksAPI.searchDependencyTasks(task.id, query);
      setSearchResults(response.data.results || []);
    } catch (error) {
      console.error('Failed to search tasks:', error);
    } finally {
      setIsSearching(false);
    }
  };

  const handleAddDependency = async (dependsOnTaskId) => {
    setIsAdding(true);
    try {
      await tasksAPI.addDependency(task.id, dependsOnTaskId);
      showSuccess('Dependency added successfully');
      setShowAdd(false);
      setSearchQuery('');
      setSearchResults([]);
      fetchDependencies();
    } catch (error) {
      showError(error, 'Failed to add dependency');
    } finally {
      setIsAdding(false);
    }
  };

  const handleDeleteDependency = async (dependencyId, taskTitle) => {
    const confirmed = await confirmDelete(taskTitle, {
      text: 'This will remove the dependency link.',
    });
    if (confirmed) {
      try {
        await tasksAPI.deleteDependency(dependencyId);
        showSuccess('Dependency removed successfully');
        fetchDependencies();
      } catch (error) {
        showError(error, 'Failed to remove dependency');
      }
    }
  };

  return (
    <div className="space-y-4">
      {/* Blocked By Section */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <h3 className="text-sm font-medium text-gray-700 dark:text-gray-300 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-orange-500" />
            Blocked By ({dependencies.blocked_by.length})
          </h3>
          <button
            onClick={() => setShowAdd(!showAdd)}
            className="text-xs text-indigo-600 hover:text-indigo-700 dark:text-indigo-400"
          >
            + Add Dependency
          </button>
        </div>

        {dependencies.blocked_by.length === 0 ? (
          <p className="text-sm text-gray-500 dark:text-gray-400 italic">No blocking dependencies</p>
        ) : (
          <div className="space-y-2">
            {dependencies.blocked_by.map((dep) => (
              <div
                key={dep.id}
                className="flex items-center justify-between p-2 bg-orange-50 dark:bg-orange-900/20 border border-orange-200 dark:border-orange-800 rounded-lg"
              >
                <div className="flex items-center gap-2">
                  <Link2 className="w-4 h-4 text-orange-500" />
                  <div>
                    <p className="text-sm font-medium text-gray-900 dark:text-white">
                      {dep.depends_on_title}
                    </p>
                    <p className="text-xs text-gray-500 dark:text-gray-400">Must be completed first</p>
                  </div>
                </div>
                <button
                  onClick={() => handleDeleteDependency(dep.id, dep.depends_on_title)}
                  className="p-1 text-red-600 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-900/20 rounded"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Blocking Section */}
      {dependencies.blocking.length > 0 && (
        <div>
          <h3 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            Blocking ({dependencies.blocking.length})
          </h3>
          <div className="space-y-2">
            {dependencies.blocking.map((dep) => (
              <div
                key={dep.id}
                className="flex items-center justify-between p-2 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg"
              >
                <div className="flex items-center gap-2">
                  <Link2 className="w-4 h-4 text-blue-500" />
                  <p className="text-sm font-medium text-gray-900 dark:text-white">
                    {dep.task_title}
                  </p>
                </div>
                <button
                  onClick={() => handleDeleteDependency(dep.id, dep.task_title)}
                  className="p-1 text-red-600 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-900/20 rounded"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Add Dependency */}
      {showAdd && (
        <div className="border border-gray-300 dark:border-gray-600 rounded-lg p-3">
          <div className="relative mb-2">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => handleSearch(e.target.value)}
              placeholder="Search tasks to link..."
              className="w-full pl-10 pr-4 py-2 border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none"
              autoFocus
            />
          </div>

          {isSearching && (
            <p className="text-sm text-gray-500 dark:text-gray-400 text-center py-2">
              Searching...
            </p>
          )}

          {!isSearching && searchQuery.length >= 2 && searchResults.length === 0 && (
            <p className="text-sm text-gray-500 dark:text-gray-400 text-center py-2">
              No tasks found
            </p>
          )}

          {searchResults.length > 0 && (
            <div className="max-h-40 overflow-y-auto space-y-1">
              {searchResults.map((result) => (
                <button
                  key={result.id}
                  onClick={() => handleAddDependency(result.id)}
                  disabled={isAdding}
                  className="w-full text-left px-3 py-2 hover:bg-gray-100 dark:hover:bg-gray-600 rounded-lg transition disabled:opacity-50"
                >
                  <p className="text-sm font-medium text-gray-900 dark:text-white">
                    {result.title}
                  </p>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    {result.priority} • {result.list}
                  </p>
                </button>
              ))}
            </div>
          )}

          <button
            onClick={() => {
              setShowAdd(false);
              setSearchQuery('');
              setSearchResults([]);
            }}
            className="mt-2 w-full px-3 py-1 text-sm text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-600 rounded transition"
          >
            Cancel
          </button>
        </div>
      )}
    </div>
  );
}
