/**
 * Custom hook for keyboard shortcuts
 * Provides global keyboard shortcuts throughout the application
 */

import { useEffect, useCallback, useState } from 'react'
import { useNavigate } from 'react-router-dom'

/**
 * Keyboard shortcuts configuration
 */
export const SHORTCUTS = {
  // Navigation shortcuts
  'G + D': { description: 'Go to Dashboard', action: 'navigate', path: '/dashboard' },
  'G + H': { description: 'Go to Home', action: 'navigate', path: '/' },
  'G + B': { description: 'Go to Boards', action: 'navigate', path: '/dashboard' },

  // Task shortcuts (when on board page)
  'C': { description: 'Create new task', action: 'createTask' },
  'N': { description: 'Create new list', action: 'createList' },
  'S': { description: 'Search tasks', action: 'search' },
  'Escape': { description: 'Close modal/drawer', action: 'closeModal' },

  // Board shortcuts
  'B + N': { description: 'Create new board', action: 'createBoard' },
  'B + S': { description: 'Open board settings', action: 'boardSettings' },

  // Task operations
  'E': { description: 'Edit selected task', action: 'editTask' },
  'Delete': { description: 'Delete selected task', action: 'deleteTask' },
  'A': { description: 'Assign task', action: 'assignTask' },

  // View shortcuts
  'D': { description: 'Toggle dark mode', action: 'toggleTheme' },
  '/': { description: 'Focus search', action: 'focusSearch' },

  // Help
  '?': { description: 'Show keyboard shortcuts', action: 'showHelp' },
}

/**
 * Hook to handle keyboard shortcuts
 */
export function useKeyboardShortcuts(options = {}) {
  const {
    onCreateTask,
    onCreateList,
    onCreateBoard,
    onSearch,
    onCloseModal,
    onBoardSettings,
    onEditTask,
    onDeleteTask,
    onAssignTask,
    onToggleTheme,
    onFocusSearch,
    onShowHelp,
    disabled = false,
  } = options

  const navigate = useNavigate()

  // Track pressed keys for chord shortcuts (e.g., G + D)
  const pressedKeys = new Set()
  let chordTimeout = null

  const handleKeyDown = useCallback(
    (event) => {
      if (disabled) return

      // Ignore if user is typing in an input, textarea, or contenteditable
      const target = event.target
      const isInputField =
        target.tagName === 'INPUT' ||
        target.tagName === 'TEXTAREA' ||
        target.isContentEditable ||
        target.getAttribute('contenteditable') === 'true'

      // Allow shortcuts if they specifically target inputs (like / for search)
      const key = event.key.toUpperCase()

      // Special handling for search focus (/) - only when not in input
      if (key === '/' && !isInputField) {
        event.preventDefault()
        if (onFocusSearch) onFocusSearch()
        return
      }

      // Ignore other shortcuts when in input field
      if (isInputField) {
        // Allow Escape to close input or modal
        if (key === 'ESCAPE' && onCloseModal) {
          onCloseModal()
        }
        return
      }

      // Single key shortcuts
      switch (key) {
        case 'C':
          event.preventDefault()
          if (onCreateTask) onCreateTask()
          break
        case 'N':
          event.preventDefault()
          if (onCreateList) onCreateList()
          break
        case 'S':
          event.preventDefault()
          if (onSearch) onSearch()
          break
        case 'E':
          event.preventDefault()
          if (onEditTask) onEditTask()
          break
        case 'A':
          event.preventDefault()
          if (onAssignTask) onAssignTask()
          break
        case 'DELETE':
        case 'BACKSPACE':
          event.preventDefault()
          if (onDeleteTask) onDeleteTask()
          break
        case 'D':
          event.preventDefault()
          if (onToggleTheme) onToggleTheme()
          break
        case 'ESCAPE':
          event.preventDefault()
          if (onCloseModal) onCloseModal()
          break
        case '?':
          event.preventDefault()
          if (onShowHelp) onShowHelp()
          break
      }

      // Chord shortcuts (e.g., G + D)
      pressedKeys.add(key)

      // Clear previous timeout
      if (chordTimeout) {
        clearTimeout(chordTimeout)
      }

      // Set timeout to clear pressed keys
      chordTimeout = setTimeout(() => {
        pressedKeys.clear()
      }, 500)

      // Check for chord shortcuts
      if (pressedKeys.has('G')) {
        if (pressedKeys.has('D')) {
          event.preventDefault()
          pressedKeys.clear()
          navigate('/dashboard')
        } else if (pressedKeys.has('H')) {
          event.preventDefault()
          pressedKeys.clear()
          navigate('/')
        } else if (pressedKeys.has('B')) {
          event.preventDefault()
          pressedKeys.clear()
          navigate('/dashboard')
        }
      }

      if (pressedKeys.has('B')) {
        if (pressedKeys.has('N')) {
          event.preventDefault()
          pressedKeys.clear()
          if (onCreateBoard) onCreateBoard()
        } else if (pressedKeys.has('S')) {
          event.preventDefault()
          pressedKeys.clear()
          if (onBoardSettings) onBoardSettings()
        }
      }
    },
    [
      disabled,
      navigate,
      onCreateTask,
      onCreateList,
      onCreateBoard,
      onSearch,
      onCloseModal,
      onBoardSettings,
      onEditTask,
      onDeleteTask,
      onAssignTask,
      onToggleTheme,
      onFocusSearch,
      onShowHelp,
    ]
  )

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown)
    return () => {
      window.removeEventListener('keydown', handleKeyDown)
      if (chordTimeout) {
        clearTimeout(chordTimeout)
      }
    }
  }, [handleKeyDown])

  return { SHORTCUTS }
}

/**
 * Hook to show keyboard shortcuts help modal
 */
export function useShortcutsHelp() {
  const [isOpen, setIsOpen] = useState(false)

  const openHelp = useCallback(() => setIsOpen(true), [])
  const closeHelp = useCallback(() => setIsOpen(false), [])

  return {
    isShortcutsHelpOpen: isOpen,
    openShortcutsHelp: openHelp,
    closeShortcutsHelp: closeHelp,
  }
}
