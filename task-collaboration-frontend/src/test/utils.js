/**
 * Test utilities and helpers
 */

import { render } from '@testing-library/react'
import { BrowserRouter } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { AuthProvider } from '../context/AuthContext'
import { ThemeProvider } from '../context/ThemeContext'
import { ToastProvider } from '../context/ToastContext'

/**
 * Create a test QueryClient with disabled retries
 */
export function createTestQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
        gcTime: 0,
      },
    },
  })
}

/**
 * Wrapper component with all providers
 */
function AllTheProviders({ children }) {
  const queryClient = createTestQueryClient()

  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <ThemeProvider>
          <AuthProvider>
            <ToastProvider>
              {children}
            </ToastProvider>
          </AuthProvider>
        </ThemeProvider>
      </BrowserRouter>
    </QueryClientProvider>
  )
}

/**
 * Custom render function with providers
 */
export function renderWithProviders(ui, options = {}) {
  return render(ui, { wrapper: AllTheProviders, ...options }
  )
}

/**
 * Mock API response helper
 */
export function createMockResponse(data, status = 200) {
  return {
    data,
    status,
    statusText: status === 200 ? 'OK' : 'Error',
    headers: {},
    config: {},
  }
}

/**
 * Create mock task data
 */
export function createMockTask(overrides = {}) {
  return {
    id: 1,
    title: 'Test Task',
    description: 'Test description',
    position_order: 0,
    priority: 'medium',
    is_completed: false,
    labels: [],
    assignee: null,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    ...overrides,
  }
}

/**
 * Create mock list data
 */
export function createMockList(overrides = {}) {
  return {
    id: 1,
    title: 'To Do',
    position_order: 0,
    tasks: [],
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    ...overrides,
  }
}

/**
 * Create mock board data
 */
export function createMockBoard(overrides = {}) {
  return {
    id: 1,
    title: 'Test Board',
    description: 'Test board description',
    background_color: '#ffffff',
    is_public: false,
    member_count: 1,
    lists_count: 3,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    ...overrides,
  }
}

/**
 * Create mock user data
 */
export function createMockUser(overrides = {}) {
  return {
    id: 1,
    email: 'test@example.com',
    username: 'testuser',
    first_name: 'Test',
    last_name: 'User',
    ...overrides,
  }
}

/**
 * Wait for async operations
 */
export function wait(ms = 0) {
  return new Promise(resolve => setTimeout(resolve, ms))
}

/**
 * Mock localStorage
 */
export function createMockLocalStorage() {
  let store = {}
  return {
    getItem: vi.fn((key) => store[key] || null),
    setItem: vi.fn((key, value) => {
      store[key] = value.toString()
    }),
    removeItem: vi.fn((key) => {
      delete store[key]
    }),
    clear: vi.fn(() => {
      store = {}
    }),
  }
}
