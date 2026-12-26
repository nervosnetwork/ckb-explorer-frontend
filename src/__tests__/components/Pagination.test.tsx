import { fireEvent, render, screen } from '@testing-library/react'
import Pagination from '../../components/Pagination'

jest.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }))
jest.mock('../../components/HelpTip', () => ({ HelpTip: () => null }))

it('keeps the current page visible and disables controls at each boundary', () => {
  const onChange = jest.fn()
  const view = render(<Pagination currentPage={1} totalPages={5} onChange={onChange} />)
  expect(screen.getByText('1 / 5')).toBeTruthy()
  fireEvent.click(screen.getByRole('button', { name: 'pagination.first' }))
  expect(onChange).not.toHaveBeenCalled()
  fireEvent.click(screen.getByRole('button', { name: 'pagination.page 2' }))
  expect(onChange).toHaveBeenCalledWith(2)

  view.rerender(<Pagination currentPage={5} totalPages={5} onChange={onChange} />)
  expect(screen.getByDisplayValue('5')).toBeTruthy()
  fireEvent.click(screen.getByRole('button', { name: 'pagination.last' }))
  expect(onChange).toHaveBeenCalledTimes(1)
  fireEvent.click(screen.getByRole('button', { name: 'pagination.page 4' }))
  expect(onChange).toHaveBeenLastCalledWith(4)
})

it('allows a page jump and row selection without requiring hover', () => {
  const onChange = jest.fn()
  render(<Pagination currentPage={2} totalPages={5} onChange={onChange} presetPageSizes={[10, 20]} pageSize={10} />)
  const field = screen.getByRole('textbox')
  fireEvent.change(field, { target: { value: '' } })
  fireEvent.keyDown(field, { key: 'Enter' })
  fireEvent.change(field, { target: { value: '6' } })
  fireEvent.keyDown(field, { key: 'Enter' })
  expect(onChange).not.toHaveBeenCalled()
  fireEvent.change(field, { target: { value: '4' } })
  fireEvent.keyDown(field, { key: 'Enter' })
  expect(onChange).toHaveBeenCalledWith(4)
  fireEvent.change(screen.getByRole('combobox'), { target: { value: '20' } })
  expect(onChange).toHaveBeenLastCalledWith(2, 20)
})
