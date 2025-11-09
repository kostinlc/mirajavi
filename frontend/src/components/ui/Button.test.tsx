import { render } from '@testing-library/react'
import { Button } from './Button'

test('renders Button without error', () => {
  const { getByRole } = render(<Button>Click</Button>)
  expect(getByRole('button')).toBeInTheDocument()
})