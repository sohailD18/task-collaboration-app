/**
 * Tests for Toast components
 */

import { describe, it, expect, vi } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ToastProvider, useToast } from '../toast/ToastContext'
import { ToastContainer } from '../toast/ToastContainer'

// Test component that uses toast
function TestComponent() {
  const { success, error, warning, info } = useToast()

  return (
    <div>
      <button onClick={() => success('Success message')}>Success</button>
      <button onClick={() => error('Error message')}>Error</button>
      <button onClick={() => warning('Warning message')}>Warning</button>
      <button onClick={() => info('Info message')}>Info</button>
    </div>
  )
}

function renderWithToastProvider(component) {
  return render(
    <ToastProvider>
      {component}
      <ToastContainer />
    </ToastProvider>
  )
}

describe('Toast System', () => {
  it('should render success toast', async () => {
    renderWithToastProvider(<TestComponent />)

    const button = screen.getByText('Success')
    await userEvent.click(button)

    await waitFor(() => {
      expect(screen.getByText('Success message')).toBeInTheDocument()
    })
  })

  it('should render error toast', async () => {
    renderWithToastProvider(<TestComponent />)

    const button = screen.getByText('Error')
    await userEvent.click(button)

    await waitFor(() => {
      expect(screen.getByText('Error message')).toBeInTheDocument()
    })
  })

  it('should render warning toast', async () => {
    renderWithToastProvider(<TestComponent />)

    const button = screen.getByText('Warning')
    await userEvent.click(button)

    await waitFor(() => {
      expect(screen.getByText('Warning message')).toBeInTheDocument()
    })
  })

  it('should render info toast', async () => {
    renderWithToastProvider(<TestComponent />)

    const button = screen.getByText('Info')
    await userEvent.click(button)

    await waitFor(() => {
      expect(screen.getByText('Info message')).toBeInTheDocument()
    })
  })

  it('should render multiple toasts', async () => {
    renderWithToastProvider(<TestComponent />)

    await userEvent.click(screen.getByText('Success'))
    await userEvent.click(screen.getByText('Error'))

    await waitFor(() => {
      expect(screen.getByText('Success message')).toBeInTheDocument()
      expect(screen.getByText('Error message')).toBeInTheDocument()
    })
  })

  it('should dismiss toast on close button click', async () => {
    renderWithToastProvider(<TestComponent />)

    const button = screen.getByText('Success')
    await userEvent.click(button)

    await waitFor(() => {
      expect(screen.getByText('Success message')).toBeInTheDocument()
    })

    // Find and click close button
    const closeButton = screen.getByRole('button', { name: '' })
    await userEvent.click(closeButton)

    await waitFor(() => {
      expect(screen.queryByText('Success message')).not.toBeInTheDocument()
    })
  })
})
