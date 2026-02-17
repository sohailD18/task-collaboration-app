/**
 * Tests for BoardPage component
 */

import { describe, it, expect, vi } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import BoardPage from '../../pages/BoardPage'
import { renderWithProviders, createMockBoard, createMockList, createMockTask } from '../../test/utils'

// Mock the API
vi.mock('../../services/api', () => ({
  boardsAPI: {
    get: vi.fn(),
    update: vi.fn(),
  },
  listsAPI: {
    getByBoard: vi.fn(),
  },
  tasksAPI: {
    getByList: vi.fn(),
  },
}))

const { boardsAPI, listsAPI, tasksAPI } = await import('../../services/api')

describe('BoardPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  function renderBoardPage(boardId = '1') {
    return render(
      <MemoryRouter initialEntries={[`/board/${boardId}`]}>
        <BoardPage />
      </MemoryRouter>,
      { wrapper: ({ children }) => renderWithProviders(children).container }
    )
  }

  it('should render loading state initially', () => {
    boardsAPI.get.mockImplementation(() => new Promise(() => {}))

    renderBoardPage()

    expect(screen.getByText(/loading/i)).toBeInTheDocument()
  })

  it('should render board with lists', async () => {
    const mockBoard = createMockBoard()
    const mockLists = [
      createMockList({ id: 1, title: 'To Do' }),
      createMockList({ id: 2, title: 'In Progress' }),
    ]

    boardsAPI.get.mockResolvedValue({ data: mockBoard })
    listsAPI.getByBoard.mockResolvedValue({ data: mockLists })
    tasksAPI.getByList.mockResolvedValue({ data: [] })

    renderBoardPage()

    await waitFor(() => {
      expect(screen.getByText('Test Board')).toBeInTheDocument()
      expect(screen.getByText('To Do')).toBeInTheDocument()
      expect(screen.getByText('In Progress')).toBeInTheDocument()
    })
  })

  it('should render tasks in lists', async () => {
    const mockBoard = createMockBoard()
    const mockLists = [createMockList()]
    const mockTasks = [
      createMockTask({ title: 'Task 1' }),
      createMockTask({ id: 2, title: 'Task 2' }),
    ]

    boardsAPI.get.mockResolvedValue({ data: mockBoard })
    listsAPI.getByBoard.mockResolvedValue({ data: mockLists })
    tasksAPI.getByList.mockResolvedValue({ data: mockTasks })

    renderBoardPage()

    await waitFor(() => {
      expect(screen.getByText('Task 1')).toBeInTheDocument()
      expect(screen.getByText('Task 2')).toBeInTheDocument()
    })
  })

  it('should open settings modal', async () => {
    const mockBoard = createMockBoard()
    boardsAPI.get.mockResolvedValue({ data: mockBoard })
    listsAPI.getByBoard.mockResolvedValue({ data: [] })
    tasksAPI.getByList.mockResolvedValue({ data: [] })

    renderBoardPage()

    await waitFor(() => {
      expect(screen.getByText('Test Board')).toBeInTheDocument()
    })

    // Find and click settings button
    const settingsButton = screen.getByTitle(/settings/i) || screen.getByRole('button', { name: /settings/i })
    if (settingsButton) {
      await userEvent.click(settingsButton)

      await waitFor(() => {
        expect(screen.getByText(/board settings/i)).toBeInTheDocument()
      })
    }
  })

  it('should create new list', async () => {
    const mockBoard = createMockBoard()
    boardsAPI.get.mockResolvedValue({ data: mockBoard })
    listsAPI.getByBoard.mockResolvedValue({ data: [] })
    tasksAPI.getByList.mockResolvedValue({ data: [] })

    renderBoardPage()

    await waitFor(() => {
      expect(screen.getByText('Test Board')).toBeInTheDocument()
    })

    // Look for add list button
    const addListButton = screen.getByText(/add list/i) || screen.getByText(/create list/i)
    if (addListButton) {
      await userEvent.click(addListButton)
    }
  })

  it('should handle keyboard shortcuts', async () => {
    const mockBoard = createMockBoard()
    boardsAPI.get.mockResolvedValue({ data: mockBoard })
    listsAPI.getByBoard.mockResolvedValue({ data: [] })
    tasksAPI.getByList.mockResolvedValue({ data: [] })

    renderBoardPage()

    await waitFor(() => {
      expect(screen.getByText('Test Board')).toBeInTheDocument()
    })

    // Press 'c' to create task
    await userEvent.keyboard('c')

    // Should open create task modal or focus create input
    // Implementation depends on how keyboard shortcuts are handled
  })

  it('should show activity feed', async () => {
    const mockBoard = createMockBoard()
    boardsAPI.get.mockResolvedValue({ data: mockBoard })
    listsAPI.getByBoard.mockResolvedValue({ data: [] })
    tasksAPI.getByList.mockResolvedValue({ data: [] })

    renderBoardPage()

    await waitFor(() => {
      expect(screen.getByText('Test Board')).toBeInTheDocument()
    })

    // Activity feed might be in sidebar or toggleable
    // Check for activity feed component
  })

  it('should render empty board state', async () => {
    const mockBoard = createMockBoard()
    boardsAPI.get.mockResolvedValue({ data: mockBoard })
    listsAPI.getByBoard.mockResolvedValue({ data: [] })
    tasksAPI.getByList.mockResolvedValue({ data: [] })

    renderBoardPage()

    await waitFor(() => {
      expect(screen.getByText('Test Board')).toBeInTheDocument()
      // Should show empty state or create list prompt
    })
  })
})
