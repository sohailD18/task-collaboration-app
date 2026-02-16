import { useState } from 'react';
import { X, Settings as SettingsIcon, Users } from 'lucide-react';
import BoardSettings from './BoardSettings';
import MemberManager from './MemberManager';

export default function BoardSettingsModal({ board, boardId, defaultTab = 'settings', onClose, onRefresh }) {
  const [activeTab, setActiveTab] = useState(defaultTab);

  const handleUpdate = () => {
    onRefresh();
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-xl max-w-2xl w-full mx-4 max-h-[90vh] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b dark:border-gray-700">
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Board Settings</h2>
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
            onClick={() => setActiveTab('settings')}
            className={`flex-1 px-6 py-3 text-sm font-medium transition flex items-center justify-center gap-2 ${
              activeTab === 'settings'
                ? 'text-indigo-600 border-b-2 border-indigo-600 bg-indigo-50 dark:bg-indigo-900/20'
                : 'text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700'
            }`}
          >
            <SettingsIcon className="w-4 h-4" />
            Settings
          </button>
          <button
            onClick={() => setActiveTab('members')}
            className={`flex-1 px-6 py-3 text-sm font-medium transition flex items-center justify-center gap-2 ${
              activeTab === 'members'
                ? 'text-indigo-600 border-b-2 border-indigo-600 bg-indigo-50 dark:bg-indigo-900/20'
                : 'text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700'
            }`}
          >
            <Users className="w-4 h-4" />
            Members
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto">
          {activeTab === 'settings' ? (
            <BoardSettings board={board} onUpdate={handleUpdate} onCancel={onClose} />
          ) : (
            <MemberManager boardId={boardId} onUpdate={onRefresh} onClose={onClose} />
          )}
        </div>
      </div>
    </div>
  );
}
