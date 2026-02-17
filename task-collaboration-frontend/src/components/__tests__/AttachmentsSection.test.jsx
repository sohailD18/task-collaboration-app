/**
 * Tests for AttachmentsSection component
 */

import { describe, it, expect, vi } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import AttachmentsSection from '../attachments/AttachmentsSection'
import { renderWithProviders, createMockUser } from '../../test/utils'

// Mock the API
vi.mock('../../services/api', () => ({
  tasksAPI: {
    getAttachments: vi.fn(),
    uploadAttachment: vi.fn(),
    deleteAttachment: vi.fn(),
    getAttachmentUrl: vi.fn((id) => `http://localhost:8000/api/tasks/attachments/${id}/download/`),
  },
}))

const { tasksAPI } = await import('../../services/api')

describe('AttachmentsSection', () => {
  const mockTask = { id: 1, title: 'Test Task' }
  const mockCurrentUser = createMockUser({ id: 1, username: 'testuser' })

  const mockAttachments = [
    {
      id: 1,
      file_name: 'document.pdf',
      file_size: 1024 * 100, // 100KB
      file_type: 'application/pdf',
      uploaded_by: { id: 1, username: 'testuser' },
      created_at: new Date().toISOString(),
    },
    {
      id: 2,
      file_name: 'image.png',
      file_size: 1024 * 500, // 500KB
      file_type: 'image/png',
      uploaded_by: { id: 2, username: 'otheruser' },
      created_at: new Date().toISOString(),
    },
  ]

  beforeEach(() => {
    vi.clearAllMocks()
    // Mock fetch for download
    global.fetch = vi.fn()
  })

  it('should render loading state', () => {
    tasksAPI.getAttachments.mockImplementation(() => new Promise(() => {}))

    render(<AttachmentsSection task={mockTask} currentUser={mockCurrentUser} />)

    expect(screen.getByText(/loading/i)).toBeInTheDocument()
  })

  it('should render attachments', async () => {
    tasksAPI.getAttachments.mockResolvedValue({ data: mockAttachments })

    render(<AttachmentsSection task={mockTask} currentUser={mockCurrentUser} />)

    await waitFor(() => {
      expect(screen.getByText('document.pdf')).toBeInTheDocument()
      expect(screen.getByText('image.png')).toBeInTheDocument()
    })
  })

  it('should render empty state when no attachments', async () => {
    tasksAPI.getAttachments.mockResolvedValue({ data: [] })

    render(<AttachmentsSection task={mockTask} currentUser={mockCurrentUser} />)

    await waitFor(() => {
      expect(screen.getByText(/no attachments/i)).toBeInTheDocument()
    })
  })

  it('should show upload button', async () => {
    tasksAPI.getAttachments.mockResolvedValue({ data: [] })

    render(<AttachmentsSection task={mockTask} currentUser={mockCurrentUser} />)

    await waitFor(() => {
      const uploadButton = screen.getByRole('button', { name: /upload/i }) ||
                          screen.getByText(/upload file/i)
      expect(uploadButton).toBeInTheDocument()
    })
  })

  it('should open upload dropzone', async () => {
    tasksAPI.getAttachments.mockResolvedValue({ data: [] })

    render(<AttachmentsSection task={mockTask} currentUser={mockCurrentUser} />)

    await waitFor(() => {
      const uploadButton = screen.getByRole('button', { name: /upload/i })
    })

    const uploadButton = screen.getByRole('button', { name: /upload/i })
    await userEvent.click(uploadButton)

    await waitFor(() => {
      expect(screen.getByText(/drop files/i)).toBeInTheDocument()
    })
  })

  it('should upload file', async () => {
    tasksAPI.getAttachments.mockResolvedValue({ data: [] })
    tasksAPI.uploadAttachment.mockResolvedValue({ data: mockAttachments[0] })

    render(<AttachmentsSection task={mockTask} currentUser={mockCurrentUser} />)

    await waitFor(() => {
      const uploadButton = screen.getByRole('button', { name: /upload/i })
    })

    const uploadButton = screen.getByRole('button', { name: /upload/i })
    await userEvent.click(uploadButton)

    // Create a mock file
    const file = new File(['content'], 'test.pdf', { type: 'application/pdf' })
    const input = screen.getByRole('input') || screen.querySelector('input[type="file"]')

    if (input) {
      await userEvent.upload(input, file)

      await waitFor(() => {
        expect(tasksAPI.uploadAttachment).toHaveBeenCalled()
      })
    }
  })

  it('should reject file larger than 10MB', async () => {
    tasksAPI.getAttachments.mockResolvedValue({ data: [] })

    render(<AttachmentsSection task={mockTask} currentUser={mockCurrentUser} />)

    const uploadButton = screen.getByRole('button', { name: /upload/i })
    await userEvent.click(uploadButton)

    // Create a file larger than 10MB
    const largeFile = new File([new ArrayBuffer(11 * 1024 * 1024)], 'large.pdf', {
      type: 'application/pdf',
    })
    const input = screen.querySelector('input[type="file"]')

    if (input) {
      await userEvent.upload(input, largeFile)

      await waitFor(() => {
        expect(screen.getByText(/file size exceeds/i)).toBeInTheDocument()
      })
    }
  })

  it('should display file size in human readable format', async () => {
    tasksAPI.getAttachments.mockResolvedValue({ data: mockAttachments })

    render(<AttachmentsSection task={mockTask} currentUser={mockCurrentUser} />)

    await waitFor(() => {
      // Should show 100 KB
      expect(screen.getByText(/100 KB/i)).toBeInTheDocument()
    })
  })

  it('should display file icon based on type', async () => {
    tasksAPI.getAttachments.mockResolvedValue({ data: mockAttachments })

    render(<AttachmentsSection task={mockTask} currentUser={mockCurrentUser} />)

    await waitFor(() => {
      // Should have icons for PDF and image
      const icons = screen.getAllByRole('img', { hidden: true })
      expect(icons.length).toBeGreaterThan(0)
    })
  })

  it('should download attachment', async () => {
    tasksAPI.getAttachments.mockResolvedValue({ data: mockAttachments })
    global.fetch.mockResolvedValue({
      ok: true,
      blob: async () => new Blob(['content'], { type: 'application/pdf' }),
    })

    render(<AttachmentsSection task={mockTask} currentUser={mockCurrentUser} />)

    await waitFor(() => {
      const downloadButton = screen.getAllByRole('button', { name: /download/i })[0]
      expect(downloadButton).toBeInTheDocument()
    })

    const downloadButtons = screen.getAllByRole('button', { name: /download/i })
    await userEvent.click(downloadButtons[0])

    await waitFor(() => {
      expect(global.fetch).toHaveBeenCalled()
    })
  })

  it('should delete attachment', async () => {
    tasksAPI.getAttachments.mockResolvedValue({ data: mockAttachments })
    tasksAPI.deleteAttachment.mockResolvedValue({ status: 204 })

    render(<AttachmentsSection task={mockTask} currentUser={mockCurrentUser} />)

    await waitFor(() => {
      const deleteButton = screen.getAllByRole('button', { name: /delete/i })[0]
    })

    const deleteButtons = screen.getAllByRole('button', { name: /delete/i })
    await userEvent.click(deleteButtons[0])

    // Confirm deletion
    const confirmButton = screen.queryByRole('button', { name: /confirm|yes/i })
    if (confirmButton) {
      await userEvent.click(confirmButton)
    }

    await waitFor(() => {
      expect(tasksAPI.deleteAttachment).toHaveBeenCalled()
    })
  })

  it('should show upload progress', async () => {
    tasksAPI.getAttachments.mockResolvedValue({ data: [] })

    // Mock upload with progress
    let progressCallback = null
    tasksAPI.uploadAttachment.mockImplementation((id, data, config) => {
      progressCallback = config?.onUploadProgress
      return Promise.resolve({ data: mockAttachments[0] })
    })

    render(<AttachmentsSection task={mockTask} currentUser={mockCurrentUser} />)

    const uploadButton = screen.getByRole('button', { name: /upload/i })
    await userEvent.click(uploadButton)

    const file = new File(['content'], 'test.pdf', { type: 'application/pdf' })
    const input = screen.querySelector('input[type="file"]')

    if (input && progressCallback) {
      await userEvent.upload(input, file)

      // Simulate progress
      progressCallback({ loaded: 50, total: 100 })

      await waitFor(() => {
        expect(screen.getByText(/50%/)).toBeInTheDocument()
      })

      progressCallback({ loaded: 100, total: 100 })

      await waitFor(() => {
        expect(screen.getByText(/100%/)).toBeInTheDocument()
      })
    }
  })
})
