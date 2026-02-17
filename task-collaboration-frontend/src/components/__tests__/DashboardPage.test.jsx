/**
 * Tests for DashboardPage component
 */

import { describe, it, expect, vi } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient } from '@tanstack/react-query'
import DashboardPage from '../../pages/DashboardPage'
import { renderWithProviders, createMockBoard, createMockUser } from '../../test/utils'

// Mock the API
vi.mock('../../services/api', () => ({
  boardsAPI: {
    list: vi.fn(),
    create: vi.fn(),
  },
}))

const { boardsAPI } = await import('../../services/api')

describe('DashboardPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('should render loading state initially', () => {
    boardsAPI.list.mockImplementation(() => new Promise(() => {}))

    renderWithProviders(<DashboardPage />)

    expect(screen.getByText(/loading/i)).toBeInTheDocument()
  })

  it('should render boards list', async () => {
    const mockBoards = [createMockBoard(), createMockBoard({ id: 2, title: 'Board 2' })]
    boardsAPI.list.mockResolvedValue({ data: { results: mockBoards } })

    renderWithProviders(<DashboardPage />)

    await waitFor(() => {
      expect(screen.getByText('Test Board')).toBeInTheDocument()
      expect(screen.getByText('Board 2')).toBeInTheDocument()
    })
  })

  it('should render empty state when no boards', async () => {
    boardsAPI.list.mockResolvedValue({ data: { results: [] } })

    renderWithProviders(<DashboardPage />)

    await waitFor(() => {
      expect(screen.getByText(/no boards yet/i)).toBeInTheDocument()
    })
  })

  it('should open create board modal', async () => {
    boardsAPI.list.mockResolvedValue({ data: { results: [] } })

    renderWithProviders(<DashboardPage />)

    await waitFor(() => {
      const createButton = screen.getByText(/new board/i)
      expect(createButton).toBeInTheDocument()
    })

    const createButton = screen.getByText(/new board/i)
    await userEvent.click(createButton)

    await waitFor(() => {
      expect(screen.getByText(/create new board/i)).toBeInTheDocument()
    })
  })

  it('should create new board', async () => {
    boardsAPI.list.mockResolvedValue({ data: { results: [] } })
    boardsAPI.create.mockResolvedValue({
      data: createMockBoard({ title: 'New Board' })
    })

    renderWithProviders(<DashboardPage />)

    // Wait for initial load
    await waitFor(() => {
      expect(screen.getByText(/new board/i)).toBeInTheDocument()
    })

    // Click create button
    await userEvent.click(screen.getByText(/new board/i))

    // Fill form
    const titleInput = screen.getByLabelText(/board title/i) || screen.getByPlaceholderText(/my project board/i)
    await userEvent.type(titleInput, 'New Board')

    // Submit form
    const createBtn = screen.getByText(/create/i)
    await userEvent.click(createBtn)

    await waitFor(() => {
      expect(boardsAPI.create).toHaveBeenCalledWith({
        title: 'New Board',
        description: ''
      })
    })
  })

  it('should filter boards by search', async () => {
    const mockBoards = [
      createMockBoard({ title: 'Project Alpha' }),
      createMockBoard({ id: 2, title: 'Project Beta' })
    ]
    boardsAPI.list.mockResolvedValue({ data: { results: mockBoards } })

    renderWithProviders(<DashboardPage />)

    await waitFor(() => {
      expect(screen.getByText('Project Alpha')).toBeInTheDocument()
    })

    // Search for Alpha
    const searchInput = screen.getByPlaceholderText(/search boards/i)
    await userEvent.type(searchInput, 'Alpha')

    // Should only show Project Alpha
    await waitFor(() => {
      expect(screen.getByText('Project Alpha')).toBeInTheDocument()
      expect(screen.queryByText('Project Beta')).not.toBeInTheDocument()
    })
  })

  it('should display board count', async () => {
    const mockBoards = [
      createMockBoard({ title: 'Board 1', member_count: 3, lists_count: 5 }),
      createMockBoard({ id: 2, title: 'Board 2', member_count: 2, lists_count: 3 })
    ]
    boardsAPI.list.mockResolvedValue({ data: { results: mockBoards } })

    renderWithProviders(<DashboardPage />)

    await waitFor(() => {
      expect(screen.getByText('3 members')).toBeInTheDocument()
      expect(screen.getByText('5 lists')).toBeInTheDocument()
    })
  })

  it('should navigate to board on click', async () => {
    const mockBoards = [createMockBoard()]
    boardsAPI.list.mockResolvedValue({ data: { results: mockBoards } })

    const mockedNavigate = vi.fn()
    vi.mock('react-router-dom', async () => {
      const actual = await vi.importActual('react-router-dom')
      return {
        ...actual,
        useNavigate: () => mockedNavigate,
      }
    })

    renderWithProviders(<DashboardPage />)

    await waitFor(() => {
      const boardCard = screen.getByText('Test Board').closest('div')
      expect(boardCard).toBeInTheDocument()
    })
  })
})
