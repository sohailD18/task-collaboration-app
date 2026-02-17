/**
 * Tests for TaskCard component
 */

import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { TaskCard } from '../task/TaskCard'
import { createMockTask } from '../../test/utils'

const mockOnEdit = vi.fn()
const mockOnDelete = vi.fn()

describe('TaskCard', () => {
  it('should render task title', () => {
    const task = createMockTask({ title: 'Test Task Title' })
    render(<TaskCard task={task} onEdit={mockOnEdit} onDelete={mockOnDelete} />)

    expect(screen.getByText('Test Task Title')).toBeInTheDocument()
  })

  it('should render task description', () => {
    const task = createMockTask({ description: 'Test description' })
    render(<TaskCard task={task} onEdit={mockOnEdit} onDelete={mockOnDelete} />)

    expect(screen.getByText('Test description')).toBeInTheDocument()
  })

  it('should render priority badge', () => {
    const task = createMockTask({ priority: 'high' })
    render(<TaskCard task={task} onEdit={mockOnEdit} onDelete={mockOnDelete} />)

    expect(screen.getByText('high')).toBeInTheDocument()
  })

  it('should render labels', () => {
    const task = createMockTask({
      labels: [
        { id: 1, name: 'Bug', color: '#ff0000' },
        { id: 2, name: 'Feature', color: '#00ff00' }
      ]
    })
    render(<TaskCard task={task} onEdit={mockOnEdit} onDelete={mockOnDelete} />)

    expect(screen.getByText('Bug')).toBeInTheDocument()
    expect(screen.getByText('Feature')).toBeInTheDocument()
  })

  it('should call onEdit when clicked', async () => {
    const task = createMockTask()
    render(<TaskCard task={task} onEdit={mockOnEdit} onDelete={mockOnDelete} />)

    const card = screen.getByRole('article') || screen.getByText(task.title).closest('div')
    await userEvent.click(card)

    expect(mockOnEdit).toHaveBeenCalledWith(task)
  })

  it('should render assignee if present', () => {
    const task = createMockTask({
      assignee: { id: 1, email: 'user@example.com', username: 'testuser' }
    })
    render(<TaskCard task={task} onEdit={mockOnEdit} onDelete={mockOnDelete} />)

    expect(screen.getByText('testuser')).toBeInTheDocument()
  })

  it('should show completed state', () => {
    const task = createMockTask({ is_completed: true })
    const { container } = render(
      <TaskCard task={task} onEdit={mockOnEdit} onDelete={mockOnDelete} />
    )

    const checkbox = container.querySelector('input[type="checkbox"]')
    expect(checkbox).toBeChecked()
  })
})
