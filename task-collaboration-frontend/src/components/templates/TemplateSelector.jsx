import { useState, useEffect } from 'react';
import { FileText, Clock, Check } from 'lucide-react';
import { templatesAPI } from '../../services/api';
import { showError } from '../../utils/toast';

export default function TemplateSelector({ listId, onTaskCreated }) {
  const [templates, setTemplates] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [showTemplates, setShowTemplates] = useState(false);

  useEffect(() => {
    fetchTemplates();
  }, []);

  const fetchTemplates = async () => {
    setIsLoading(true);
    try {
      const response = await templatesAPI.list();
      setTemplates(response.data.results || response.data);
    } catch (error) {
      console.error('Failed to fetch templates:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleUseTemplate = async (template) => {
    if (!listId) {
      showError(null, 'Please select a list first');
      return;
    }

    try {
      const response = await templatesAPI.createTask(template.id, { list_id: listId });
      onTaskCreated && onTaskCreated(response.data);
    } catch (error) {
      showError(error, 'Failed to create task from template');
    }
  };

  return (
    <div className="relative">
      <button
        onClick={() => setShowTemplates(!showTemplates)}
        className="flex items-center gap-2 px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition"
      >
        <FileText className="w-4 h-4" />
        Use Template
      </button>

      {showTemplates && (
        <>
          <div
            className="fixed inset-0 z-10"
            onClick={() => setShowTemplates(false)}
          ></div>
          <div className="absolute top-full left-0 mt-2 w-80 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg shadow-xl z-20">
            <div className="p-3 border-b dark:border-gray-700">
              <h3 className="font-semibold text-gray-900 dark:text-white">Task Templates</h3>
              <p className="text-xs text-gray-500 dark:text-gray-400">Quickly create tasks from templates</p>
            </div>

            {isLoading ? (
              <div className="p-4 text-center text-gray-500 dark:text-gray-400">
                Loading templates...
              </div>
            ) : templates.length === 0 ? (
              <div className="p-4 text-center text-gray-500 dark:text-gray-400">
                No templates available
              </div>
            ) : (
              <div className="max-h-64 overflow-y-auto">
                {templates.map((template) => (
                  <button
                    key={template.id}
                    onClick={() => {
                      handleUseTemplate(template);
                      setShowTemplates(false);
                    }}
                    className="w-full text-left p-3 hover:bg-gray-50 dark:hover:bg-gray-700 border-b dark:border-gray-700 last:border-b-0 transition"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-gray-900 dark:text-white truncate">
                          {template.name}
                        </p>
                        {template.description && (
                          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1 line-clamp-2">
                            {template.description}
                          </p>
                        )}
                        <div className="flex items-center gap-3 mt-2">
                          <span className={`text-xs px-2 py-0.5 rounded-full ${
                            template.priority === 'urgent' ? 'bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-300' :
                            template.priority === 'high' ? 'bg-orange-100 text-orange-700 dark:bg-orange-900 dark:text-orange-300' :
                            template.priority === 'low' ? 'bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300' :
                            'bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-300'
                          }`}>
                            {template.priority}
                          </span>
                          {template.due_days_from_now !== null && (
                            <span className="text-xs text-gray-500 dark:text-gray-400 flex items-center gap-1">
                              <Clock className="w-3 h-3" />
                              {template.due_days_from_now}d
                            </span>
                          )}
                          {template.labels && template.labels.length > 0 && (
                            <span className="text-xs text-gray-500 dark:text-gray-400">
                              {template.labels.length} labels
                            </span>
                          )}
                        </div>
                      </div>
                      <Check className="w-4 h-4 text-indigo-600 dark:text-indigo-400 flex-shrink-0 mt-1" />
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
