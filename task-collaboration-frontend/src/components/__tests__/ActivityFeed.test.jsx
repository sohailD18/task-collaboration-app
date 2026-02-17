/**
 * Tests for ActivityFeed component
 */

import { describe, it, expect, vi } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import ActivityFeed from '../activity/ActivityFeed'
import { renderWithProviders } from '../../test/utils'

// Mock the API
vi.mock('../../services/api', () => ({
  boardsAPI: {
    getActivity: vi.fn(),
  },
}))

const { boardsAPI } = await import('../../services/api')

describe('ActivityFeed', () => {
  const mockActivities = [
    {
      id: 1,
      action_type: 'task_created',
      user: { username: 'testuser', email: 'test@example.com' },
      entity_type: 'task',
      entity_id: 1,
      created_at: new Date(Date.now() - 5 * 60 * 1000).toISOString(),
    },
    {
      id: 2,
      action_type: 'board_updated',
      user: { username: 'otheruser', email: 'other@example.com' },
      entity_type: 'board',
      entity_id: 1,
      created_at: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
    },
  ]

  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('should render loading state', () => {
    boardsAPI.getActivity.mockImplementation(() => new Promise(() => {}))

    render(<ActivityFeed boardId={1} />)

    expect(screen.getByText(/loading/i)).toBeInTheDocument()
  })

  it('should render activities', async () => {
    boardsAPI.getActivity.mockResolvedValue({ data: mockActivities })

    render(<ActivityFeed boardId={1} />)

    await waitFor(() => {
      expect(screen.getByText(/testuser/i)).toBeInTheDocument()
      expect(screen.getByText(/otheruser/i)).toBeInTheDocument()
    })
  })

  it('should render empty state when no activities', async () => {
    boardsAPI.getActivity.mockResolvedValue({ data: [] })

    render(<ActivityFeed boardId={1} />)

    await waitFor(() => {
      expect(screen.getByText(/no activity/i)).toBeInTheDocument()
    })
  })

  it('should display time ago format', async () => {
    boardsAPI.getActivity.mockResolvedValue({ data: mockActivities })

    render(<ActivityFeed boardId={1} />)

    await waitFor(() => {
      // Should show relative time like "5m ago" or "2h ago"
      expect(screen.getByText(/ago/i)).toBeInTheDocument()
    })
  })

  it('should limit activities', async () => {
    boardsAPI.getActivity.mockResolvedValue({ data: mockActivities })

    render(<ActivityFeed boardId={1} limit={1} />)

    await waitFor(() => {
      // Should only show 1 activity
      const activities = screen.getAllByText(/ago/i)
      expect(activities.length).toBe(1)
    })
  })

  it('should display action type icons', async () => {
    boardsAPI.getActivity.mockResolvedValue({ data: mockActivities })

    render(<ActivityFeed boardId={1} />)

    await waitFor(() => {
      // Should have icons for different action types
      const icons = screen.getAllByRole('img', { hidden: true })
      expect(icons.length).toBeGreaterThan(0)
    })
  })

  it('should handle different action types', async () => {
    const allActionTypes = [
      'task_created',
      'task_updated',
      'task_deleted',
      'task_moved',
      'list_created',
      'board_updated',
      'member_added',
    ]

    const activities = allActionTypes.map((action, index) => ({
      id: index,
      action_type: action,
      user: { username: 'testuser' },
      created_at: new Date().toISOString(),
    }))

    boardsAPI.getActivity.mockResolvedValue({ data: activities })

    render(<ActivityFeed boardId={1} />)

    await waitFor(() => {
      allActionTypes.forEach(action => {
        // Should display all action types
        expect(screen.getByText(action.replace('_', ' '))).toBeInTheDocument()
      })
    })
  })

  it('should refresh activities', async () => {
    boardsAPI.getActivity.mockResolvedValue({ data: mockActivities })

    const { rerender } = render(<ActivityFeed boardId={1} />)

    await waitFor(() => {
      expect(boardsAPI.getActivity).toHaveBeenCalledTimes(1)
    })

    // Re-render with same boardId should call API again
    rerender(<ActivityFeed boardId={1} />)

    await waitFor(() => {
      expect(boardsAPI.getActivity).toHaveBeenCalledTimes(2)
    })
  })

  it('should handle API errors gracefully', async () => {
    boardsAPI.getActivity.mockRejectedValue(new Error('Failed to fetch'))

    render(<ActivityFeed boardId={1} />)

    await waitFor(() => {
      // Should show error state or empty state
      const errorElement = screen.queryByText(/error/i) || screen.queryByText(/no activity/i)
      expect(errorElement).toBeInTheDocument()
    })
  })

  it('should display skeleton during loading', async () => {
    boardsAPI.getActivity.mockImplementation(() => new Promise(() => {}))

    render(<ActivityFeed boardId={1} />)

    // Should show skeleton loaders
    await waitFor(() => {
      const skeleton = screen.queryByText(/loading/i) || screen.queryByTestId(/skeleton/i)
      expect(skeleton).toBeInTheDocument()
    })
  })
})
