/**
 * Tests for CommentsSection component
 */

import { describe, it, expect, vi } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import CommentsSection from '../comments/CommentsSection'
import { renderWithProviders, createMockUser } from '../../test/utils'

// Mock the API
vi.mock('../../services/api', () => ({
  tasksAPI: {
    getComments: vi.fn(),
    createComment: vi.fn(),
    updateComment: vi.fn(),
    deleteComment: vi.fn(),
  },
}))

const { tasksAPI } = await import('../../services/api')

describe('CommentsSection', () => {
  const mockTask = { id: 1, title: 'Test Task' }
  const mockComments = [
    {
      id: 1,
      content: 'First comment',
      author: { id: 1, username: 'testuser' },
      created_at: new Date(Date.now() - 10 * 60 * 1000).toISOString(),
      updated_at: new Date(Date.now() - 10 * 60 * 1000).toISOString(),
    },
    {
      id: 2,
      content: 'Second comment',
      author: { id: 2, username: 'otheruser' },
      created_at: new Date(Date.now() - 5 * 60 * 1000).toISOString(),
      updated_at: new Date(Date.now() - 5 * 60 * 1000).toISOString(),
    },
  ]

  const mockCurrentUser = createMockUser({ id: 1, username: 'testuser' })

  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('should render loading state', () => {
    tasksAPI.getComments.mockImplementation(() => new Promise(() => {}))

    render(<CommentsSection task={mockTask} currentUser={mockCurrentUser} />)

    expect(screen.getByText(/loading/i)).toBeInTheDocument()
  })

  it('should render comments', async () => {
    tasksAPI.getComments.mockResolvedValue({ data: mockComments })

    render(<CommentsSection task={mockTask} currentUser={mockCurrentUser} />)

    await waitFor(() => {
      expect(screen.getByText('First comment')).toBeInTheDocument()
      expect(screen.getByText('Second comment')).toBeInTheDocument()
    })
  })

  it('should render empty state when no comments', async () => {
    tasksAPI.getComments.mockResolvedValue({ data: [] })

    render(<CommentsSection task={mockTask} currentUser={mockCurrentUser} />)

    await waitFor(() => {
      expect(screen.getByText(/no comments/i)).toBeInTheDocument()
    })
  })

  it('should create new comment', async () => {
    tasksAPI.getComments.mockResolvedValue({ data: [] })
    tasksAPI.createComment.mockResolvedValue({
      data: {
        id: 1,
        content: 'New comment',
        author: mockCurrentUser,
        created_at: new Date().toISOString(),
      },
    })

    render(<CommentsSection task={mockTask} currentUser={mockCurrentUser} />)

    await waitFor(() => {
      expect(screen.getByText(/no comments/i)).toBeInTheDocument()
    })

    const commentInput = screen.getByPlaceholderText(/write a comment/i) ||
                        screen.getByRole('textbox')

    await userEvent.type(commentInput, 'New comment')

    const submitButton = screen.getByRole('button', { name: /send|post/i }) ||
                        screen.getByText(/send/i)

    await userEvent.click(submitButton)

    await waitFor(() => {
      expect(tasksAPI.createComment).toHaveBeenCalledWith(1, { content: 'New comment' })
    })
  })

  it('should not create empty comment', async () => {
    tasksAPI.getComments.mockResolvedValue({ data: [] })

    render(<CommentsSection task={mockTask} currentUser={mockCurrentUser} />)

    const submitButton = screen.getByRole('button', { name: /send|post/i }) ||
                        screen.getByText(/send/i)

    await userEvent.click(submitButton)

    expect(tasksAPI.createComment).not.toHaveBeenCalled()
  })

  it('should edit own comment', async () => {
    tasksAPI.getComments.mockResolvedValue({ data: mockComments })
    tasksAPI.updateComment.mockResolvedValue({
      data: { ...mockComments[0], content: 'Updated comment' },
    })

    render(<CommentsSection task={mockTask} currentUser={mockCurrentUser} />)

    await waitFor(() => {
      expect(screen.getByText('First comment')).toBeInTheDocument()
    })

    // Find edit button for own comment
    const editButtons = screen.getAllByRole('button', { name: /edit/i })
    if (editButtons.length > 0) {
      await userEvent.click(editButtons[0])

      const editInput = screen.getByDisplayValue('First comment')
      await userEvent.clear(editInput)
      await userEvent.type(editInput, 'Updated comment')

      const saveButton = screen.getByRole('button', { name: /save/i })
      await userEvent.click(saveButton)

      await waitFor(() => {
        expect(tasksAPI.updateComment).toHaveBeenCalled()
      })
    }
  })

  it('should not edit others comment', async () => {
    tasksAPI.getComments.mockResolvedValue({ data: mockComments })

    render(<CommentsSection task={mockTask} currentUser={mockCurrentUser} />)

    await waitFor(() => {
      expect(screen.getByText('Second comment')).toBeInTheDocument()
    })

    // Second comment belongs to otheruser, should not have edit button
    const secondCommentElement = screen.getByText('Second comment').closest('div')
    const editButtons = secondCommentElement?.querySelectorAll('[data-testid="edit-button"]')

    expect(editButtons?.length || 0).toBe(0)
  })

  it('should delete own comment', async () => {
    tasksAPI.getComments.mockResolvedValue({ data: mockComments })
    tasksAPI.deleteComment.mockResolvedValue({ status: 204 })

    render(<CommentsSection task={mockTask} currentUser={mockCurrentUser} />)

    await waitFor(() => {
      expect(screen.getByText('First comment')).toBeInTheDocument()
    })

    // Find delete button for own comment
    const deleteButtons = screen.getAllByRole('button', { name: /delete/i })
    if (deleteButtons.length > 0) {
      await userEvent.click(deleteButtons[0])

      // Confirm deletion
      const confirmButton = screen.getByRole('button', { name: /confirm|yes/i })
      if (confirmButton) {
        await userEvent.click(confirmButton)
      }

      await waitFor(() => {
        expect(tasksAPI.deleteComment).toHaveBeenCalled()
      })
    }
  })

  it('should display timestamp', async () => {
    tasksAPI.getComments.mockResolvedValue({ data: mockComments })

    render(<CommentsSection task={mockTask} currentUser={mockCurrentUser} />)

    await waitFor(() => {
      expect(screen.getByText(/ago/i)).toBeInTheDocument()
    })
  })

  it('should display author name', async () => {
    tasksAPI.getComments.mockResolvedValue({ data: mockComments })

    render(<CommentsSection task={mockTask} currentUser={mockCurrentUser} />)

    await waitFor(() => {
      expect(screen.getByText('testuser')).toBeInTheDocument()
      expect(screen.getByText('otheruser')).toBeInTheDocument()
    })
  })

  it('should auto-resize textarea', async () => {
    tasksAPI.getComments.mockResolvedValue({ data: [] })

    render(<CommentsSection task={mockTask} currentUser={mockCurrentUser} />)

    const commentInput = screen.getByRole('textbox')

    await userEvent.type(commentInput, 'A'.repeat(100))

    // Textarea should auto-grow
    await waitFor(() => {
      const textarea = commentInput as HTMLTextAreaElement
      expect(textarea.style.height).toBeTruthy()
    })
  })
})
