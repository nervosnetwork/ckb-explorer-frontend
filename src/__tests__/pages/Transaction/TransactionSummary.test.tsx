import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import '../../../utils/i18n'
import { TransactionSummary } from '../../../pages/Transaction/TransactionComp/TransactionSummary'

jest.mock('../../../services/ExplorerService', () => ({ useLatestBlockNumberState: () => ({ data: 107 }) }))
jest.mock('../../../components/RawTransactionView', () => () => <div>Raw content</div>)
jest.mock('../../../components/TransactionParameters', () => () => <div>Parameters content</div>)

const summary = {
  hash: `0x${'a'.repeat(64)}`,
  status: 'committed',
  blockNumber: 100,
  timestamp: '2026-01-01',
  fee: 1000,
  feeRate: '2,000',
  size: '496 Bytes',
  cycles: '100',
  professional: true,
  onExport: jest.fn(),
}

it('shows the full hash, confirmation count and fee for a committed transaction', () => {
  render(
    <MemoryRouter>
      <TransactionSummary {...summary} />
    </MemoryRouter>,
  )
  expect(screen.getByText(summary.hash)).toBeTruthy()
  expect(screen.getByText('7 Confirmations')).toBeTruthy()
  expect(screen.getByRole('link', { name: '100' }).getAttribute('href')).toBe('/block/100')
  expect(screen.getByText(/2,000 shannons\/kB/)).toBeTruthy()
  fireEvent.click(screen.getByRole('button', { name: 'Export Transaction' }))
  expect(summary.onExport).toHaveBeenCalledTimes(1)
  fireEvent.click(screen.getByRole('button', { name: 'Parameters' }))
  expect(screen.getByText('Parameters content')).toBeTruthy()
  fireEvent.click(screen.getByRole('button', { name: 'Raw' }))
  expect(screen.getByText('Raw content')).toBeTruthy()
  expect(screen.queryByText('Parameters content')).toBeNull()
})

it.each(['pending', 'rejected', 'untracked'])(
  'omits block and professional-only actions in lite mode for %s',
  status => {
    render(
      <MemoryRouter>
        <TransactionSummary {...summary} status={status} professional={false} />
      </MemoryRouter>,
    )
    expect(screen.getByText(new RegExp(`^${status}$`, 'i'))).toBeTruthy()
    expect(screen.queryByRole('link')).toBeNull()
    expect(screen.queryByText('Transaction Fee')).toBeNull()
    expect(screen.queryByRole('button', { name: 'Raw' })).toBeNull()
  },
)
