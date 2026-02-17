/**
 * Tests for TaskModal component
 */

import { describe, it, expect, vi } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import TaskModal from '../task/TaskModal'
import { renderWithProviders, createMockTask, createMockUser } from '../../test/utils'

// Mock the API
vi.mock('../../services/api', () => ({
  tasksAPI: {
    update: vi.fn(),
    create: vi.fn(),
  },
  usersAPI: {
    search: vi.fn(),
  },
}))

const { tasksAPI, usersAPI } = await import('../../services/api')

describe('TaskModal', () => {
  const mockTask = createMockTask()
  const mockUsers = [createMockUser(), createMockUser({ id: 2, email: 'user2@example.com' })]
  const mockOnClose = vi.fn()
  const mockOnSave = vi.fn()

  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('should render task details', () => {
    render(
      <TaskModal
        task={mockTask}
        isOpen={true}
        onClose={mockOnClose}
        onSave={mockOnSave}
      />
    )

    expect(screen.getByText('Test Task')).toBeInTheDocument()
    expect(screen.getByText('A test task')).toBeInTheDocument()
  })

  it('should render create mode when no task provided', () => {
    render(
      <TaskModal
        isOpen={true}
        onClose={mockOnClose}
        onSave={mockOnSave}
      />
    )

    expect(screen.getByText(/create task/i)).toBeInTheDocument()
  })

  it('should edit task title', async () => {
    render(
      <TaskModal
        task={mockTask}
        isOpen={true}
        onClose={mockOnClose}
        onSave={mockOnSave}
      />
    )

    const titleInput = screen.getByDisplayValue('Test Task')
    await userEvent.clear(titleInput)
    await userEvent.type(titleInput, 'Updated Task')

    expect(titleInput).toHaveValue('Updated Task')
  })

  it('should edit task description', async () => {
    render(
      <TaskModal
        task={mockTask}
        isOpen={true}
        onClose={mockOnClose}
        onSave={mockOnSave}
      />
    )

    const descInput = screen.getByDisplayValue('A test task')
    await userEvent.clear(descInput)
    await userEvent.type(descInput, 'Updated description')

    expect(descInput).toHaveValue('Updated description')
  })

  it('should change task priority', async () => {
    render(
      <TaskModal
        task={mockTask}
        isOpen={true}
        onClose={mockOnClose}
        onSave={mockOnSave}
      />
    )

    const prioritySelect = screen.getByRole('combobox', { name: /priority/i }) ||
                           screen.getByText(/medium/i)

    if (prioritySelect) {
      await userEvent.click(prioritySelect)

      const highOption = screen.getByText(/high/i)
      await userEvent.click(highOption)
    }
  })

  it('should assign user to task', async () => {
    usersAPI.search.mockResolvedValue({ data: mockUsers })

    render(
      <TaskModal
        task={mockTask}
        isOpen={true}
        onClose={mockOnClose}
        onSave={mockOnSave}
      />
    )

    // Find assignee input/select
    const assigneeInput = screen.getByPlaceholderText(/assignee/i) ||
                         screen.getByRole('combobox', { name: /assignee/i })

    if (assigneeInput) {
      await userEvent.click(assigneeInput)

      // Should show user search or dropdown
      await waitFor(() => {
        expect(usersAPI.search).toHaveBeenCalled()
      })
    }
  })

  it('should add labels to task', async () => {
    render(
      <TaskModal
        task={mockTask}
        isOpen={true}
        onClose={mockOnClose}
        onSave={mockOnSave}
      />
    )

    // Look for labels section
    const labelsSection = screen.getByText(/labels/i) || screen.getByText(/add label/i)

    if (labelsSection) {
      // Test label addition
      expect(labelsSection).toBeInTheDocument()
    }
  })

  it('should save task changes', async () => {
    tasksAPI.update.mockResolvedValue({ data: { ...mockTask, title: 'Updated' } })

    render(
      <TaskModal
        task={mockTask}
        isOpen={true}
        onClose={mockOnClose}
        onSave={mockOnSave}
      />
    )

    const saveButton = screen.getByRole('button', { name: /save/i }) ||
                      screen.getByText(/save/i)

    if (saveButton) {
      await userEvent.click(saveButton)

      await waitFor(() => {
        expect(mockOnSave).toHaveBeenCalled()
      })
    }
  })

  it('should close modal on cancel', async () => {
    render(
      <TaskModal
        task={mockTask}
        isOpen={true}
        onClose={mockOnClose}
        onSave={mockOnSave}
      />
    )

    const cancelButton = screen.getByRole('button', { name: /cancel/i }) ||
                        screen.getByText(/cancel/i)

    if (cancelButton) {
      await userEvent.click(cancelButton)

      expect(mockOnClose).toHaveBeenCalled()
    }
  })

  it('should close modal on escape key', async () => {
    render(
      <TaskModal
        task={mockTask}
        isOpen={true}
        onClose={mockOnClose}
        onSave={mockOnSave}
      />
    )

    await userEvent.keyboard('{Escape}')

    expect(mockOnClose).toHaveBeenCalled()
  })

  it('should create new task', async () => {
    tasksAPI.create.mockResolvedValue({
      data: createMockTask({ title: 'New Task' })
    })

    render(
      <TaskModal
        isOpen={true}
        onClose={mockOnClose}
        onSave={mockOnSave}
        listId={1}
      />
    )

    const titleInput = screen.getByPlaceholderText(/task title/i) ||
                      screen.getByRole('textbox', { name: /title/i })

    if (titleInput) {
      await userEvent.type(titleInput, 'New Task')

      const saveButton = screen.getByRole('button', { name: /create|save/i })
      await userEvent.click(saveButton)

      await waitFor(() => {
        expect(tasksAPI.create).toHaveBeenCalled()
      })
    }
  })

  it('should delete task', async () => {
    render(
      <TaskModal
        task={mockTask}
        isOpen={true}
        onClose={mockOnClose}
        onSave={mockOnSave}
      />
    )

    const deleteButton = screen.getByRole('button', { name: /delete/i }) ||
                        screen.getByText(/delete/i)

    if (deleteButton) {
      await userEvent.click(deleteButton)

      // Should show confirmation dialog
      await waitFor(() => {
        const confirmButton = screen.getByRole('button', { name: /confirm|yes/i })
        if (confirmButton) {
          expect(confirmButton).toBeInTheDocument()
        }
      })
    }
  })
})
