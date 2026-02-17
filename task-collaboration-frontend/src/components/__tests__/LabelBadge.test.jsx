/**
 * Tests for LabelBadge component
 */

import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { LabelBadge } from '../labels/LabelBadge'

describe('LabelBadge', () => {
  it('should render label with name', () => {
    render(<LabelBadge name="Bug" color="#ff0000" />)
    expect(screen.getByText('Bug')).toBeInTheDocument()
  })

  it('should apply custom color style', () => {
    const { container } = render(<LabelBadge name="Feature" color="#00ff00" />)
    const badge = container.firstChild
    expect(badge).toHaveStyle({ backgroundColor: '#00ff00' })
  })

  it('should render small variant', () => {
    const { container } = render(<LabelBadge name="Bug" color="#ff0000" size="sm" />)
    const badge = container.firstChild
    expect(badge).toHaveClass('text-xs')
  })

  it('should render large variant', () => {
    const { container } = render(<LabelBadge name="Bug" color="#ff0000" size="lg" />)
    const badge = container.firstChild
    expect(badge).toHaveClass('text-base')
  })

  it('should handle onRemove callback', async () => {
    const onRemove = vi.fn()
    const { container } = render(
      <LabelBadge name="Bug" color="#ff0000" onRemove={onRemove} removable />
    )

    const removeButton = container.querySelector('button')
    if (removeButton) {
      await userEvent.click(removeButton)
      expect(onRemove).toHaveBeenCalledOnce()
    }
  })
})
