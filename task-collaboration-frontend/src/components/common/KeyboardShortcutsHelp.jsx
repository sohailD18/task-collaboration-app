/**
 * Keyboard Shortcuts Help Modal
 * Displays all available keyboard shortcuts in the application
 */

import React from 'react'
import { SHORTCUTS } from '../../hooks/useKeyboardShortcuts'

export default function KeyboardShortcutsHelp({ isOpen, onClose }) {
  if (!isOpen) return null

  // Group shortcuts by category
  const categories = {
    Navigation: [
      { keys: 'G + D', description: 'Go to Dashboard' },
      { keys: 'G + H', description: 'Go to Home' },
      { keys: 'G + B', description: 'Go to Boards' },
    ],
    Tasks: [
      { keys: 'C', description: 'Create new task' },
      { keys: 'N', description: 'Create new list' },
      { keys: 'E', description: 'Edit selected task' },
      { keys: 'A', description: 'Assign task to user' },
      { keys: 'Delete', description: 'Delete selected task' },
    ],
    Boards: [
      { keys: 'B + N', description: 'Create new board' },
      { keys: 'B + S', description: 'Open board settings' },
    ],
    Search: [
      { keys: 'S', description: 'Open search' },
      { keys: '/', description: 'Focus search input' },
    ],
    View: [
      { keys: 'D', description: 'Toggle dark mode' },
      { keys: 'Escape', description: 'Close modal/drawer' },
    ],
    Help: [
      { keys: '?', description: 'Show this help' },
    ],
  }

  return (
    <div
      className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4"
      onClick={onClose}
    >
      <div
        className="bg-white dark:bg-gray-800 rounded-xl shadow-2xl max-w-2xl w-full max-h-[80vh] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-gray-700">
          <div>
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
              Keyboard Shortcuts
            </h2>
            <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
              Press '?' to open this help anytime
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
            aria-label="Close"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto max-h-[60vh]">
          {Object.entries(categories).map(([category, shortcuts]) => (
            <div key={category} className="mb-6 last:mb-0">
              <h3 className="text-sm font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-3">
                {category}
              </h3>
              <div className="space-y-2">
                {shortcuts.map((shortcut) => (
                  <div
                    key={shortcut.keys}
                    className="flex items-center justify-between py-2 px-3 bg-gray-50 dark:bg-gray-700/50 rounded-lg"
                  >
                    <span className="text-gray-700 dark:text-gray-300">
                      {shortcut.description}
                    </span>
                    <div className="flex items-center gap-1">
                      {shortcut.keys.split(' + ').map((key, index) => (
                        <React.Fragment key={key}>
                          {index > 0 && <span className="text-gray-400">+</span>}
                          <kbd className="px-2 py-1 text-xs font-semibold text-gray-800 dark:text-gray-200 bg-gray-100 dark:bg-gray-600 border border-gray-300 dark:border-gray-500 rounded-md shadow-sm">
                            {key}
                          </kbd>
                        </React.Fragment>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>

        {/* Footer */}
        <div className="p-4 bg-gray-50 dark:bg-gray-700/30 border-t border-gray-200 dark:border-gray-700">
          <p className="text-sm text-gray-600 dark:text-gray-400 text-center">
            Tip: Shortcuts work anywhere in the app (except when typing in input fields)
          </p>
        </div>
      </div>
    </div>
  )
}
