/**
 * Tests for AuthContext
 */

import { describe, it, expect, vi, beforeEach } from 'vitest'
import { renderHook, act, waitFor } from '@testing-library/react'
import { AuthProvider, useAuth } from '../../context/AuthContext'
import { renderWithProviders } from '../../test/utils'

// Mock localStorage
const localStorageMock = {
  getItem: vi.fn(),
  setItem: vi.fn(),
  removeItem: vi.fn(),
  clear: vi.fn(),
}
global.localStorage = localStorageMock

// Mock the API
vi.mock('../../services/api', () => ({
  authAPI: {
    login: vi.fn(),
    register: vi.fn(),
    getProfile: vi.fn(),
    logout: vi.fn(),
  },
}))

const { authAPI } = await import('../../services/api')

describe('AuthContext', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    localStorageMock.getItem.mockReturnValue(null)
  })

  it('should provide initial auth state', () => {
    const { result } = renderHook(() => useAuth(), {
      wrapper: AuthProvider,
    })

    expect(result.current).toBeDefined()
    expect(result.current.isAuthenticated).toBe(false)
    expect(result.current.user).toBe(null)
    expect(result.current.isLoading).toBe(false)
  })

  it('should login user successfully', async () => {
    const mockUser = { email: 'test@example.com', username: 'testuser' }
    authAPI.login.mockResolvedValue({
      data: {
        access: 'token123',
        refresh: 'refresh123',
        user: mockUser,
      },
    })

    const { result } = renderHook(() => useAuth(), {
      wrapper: AuthProvider,
    })

    await act(async () => {
      await result.current.login('test@example.com', 'password123')
    })

    await waitFor(() => {
      expect(result.current.isAuthenticated).toBe(true)
      expect(result.current.user).toEqual(mockUser)
      expect(localStorageMock.setItem).toHaveBeenCalled()
    })
  })

  it('should handle login failure', async () => {
    authAPI.login.mockRejectedValue(new Error('Invalid credentials'))

    const { result } = renderHook(() => useAuth(), {
      wrapper: AuthProvider,
    })

    await act(async () => {
      try {
        await result.current.login('test@example.com', 'wrongpassword')
      } catch (error) {
        expect(error.message).toBe('Invalid credentials')
      }
    })

    expect(result.current.isAuthenticated).toBe(false)
  })

  it('should register user successfully', async () => {
    const mockUser = { email: 'new@example.com', username: 'newuser' }
    authAPI.register.mockResolvedValue({
      data: {
        access: 'token123',
        refresh: 'refresh123',
        user: mockUser,
      },
    })

    const { result } = renderHook(() => useAuth(), {
      wrapper: AuthProvider,
    })

    await act(async () => {
      await result.current.register({
        email: 'new@example.com',
        username: 'newuser',
        password: 'password123',
      })
    })

    await waitFor(() => {
      expect(result.current.isAuthenticated).toBe(true)
      expect(result.current.user).toEqual(mockUser)
    })
  })

  it('should logout user', async () => {
    // Start with logged in state
    localStorageMock.getItem.mockReturnValue('token123')

    const { result } = renderHook(() => useAuth(), {
      wrapper: AuthProvider,
    })

    // Set authenticated state
    await act(async () => {
      result.current.setUser({ email: 'test@example.com' })
      result.current.setIsAuthenticated(true)
    })

    await act(async () => {
      await result.current.logout()
    })

    expect(result.current.isAuthenticated).toBe(false)
    expect(result.current.user).toBe(null)
    expect(localStorageMock.removeItem).toHaveBeenCalled()
  })

  it('should load user from localStorage on mount', async () => {
    const mockUser = { email: 'test@example.com', username: 'testuser' }
    localStorageMock.getItem.mockImplementation((key) => {
      if (key === 'access_token') return 'token123'
      if (key === 'user') return JSON.stringify(mockUser)
      return null
    })

    authAPI.getProfile.mockResolvedValue({ data: mockUser })

    const { result } = renderHook(() => useAuth(), {
      wrapper: AuthProvider,
    })

    await waitFor(() => {
      expect(result.current.user).toEqual(mockUser)
    })
  })

  it('should update user profile', async () => {
    const updatedUser = { email: 'test@example.com', username: 'testuser', first_name: 'Test' }
    authAPI.getProfile.mockResolvedValue({ data: updatedUser })

    const { result } = renderHook(() => useAuth(), {
      wrapper: AuthProvider,
    })

    await act(async () => {
      result.current.setUser(updatedUser)
    })

    expect(result.current.user).toEqual(updatedUser)
  })
})
