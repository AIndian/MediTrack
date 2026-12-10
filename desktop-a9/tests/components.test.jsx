import React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import '@testing-library/jest-dom';
import { MedicationSummary } from '../src/MedicationSummary.jsx';
import { Card } from '../src/components/Card.jsx';
import { PageContent, PAGES } from '../src/components/Pages.jsx';

describe('MedicationSummary', () => {
  test('renders medication information accessibly', () => {
    render(<MedicationSummary medications={[{ name: 'Vitamin C', dose: '500 mg' }]} />);
    expect(screen.getByRole('list', { name: 'Medication list' })).toBeInTheDocument();
    expect(screen.getByText(/Vitamin C — 500 mg/)).toBeInTheDocument();
  });
  test('shows an empty state', () => {
    render(<MedicationSummary medications={[]} />);
    expect(screen.getByText(/No medications/)).toBeInTheDocument();
  });
  test('has no Remove buttons unless a handler is supplied', () => {
    render(<MedicationSummary medications={[{ name: 'A', dose: '1' }]} />);
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });
  test('Remove calls back with the row index', async () => {
    const onRemove = jest.fn();
    render(<MedicationSummary medications={[{ name: 'A', dose: '1' }, { name: 'B', dose: '2' }]} onRemove={onRemove} />);
    await userEvent.click(screen.getByRole('button', { name: 'Remove B' }));
    expect(onRemove).toHaveBeenCalledWith(1);
  });
});

describe('Card', () => {
  test('is an article with a heading', () => {
    render(<Card title="Hello"><p>Body</p></Card>);
    expect(screen.getByRole('article')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: 'Hello' })).toBeInTheDocument();
  });
});

describe('PageContent', () => {
  test('exposes five pages', () => expect(PAGES).toHaveLength(5));
  test.each(PAGES)('%s renders a focusable page heading', page => {
    render(<PageContent page={page} medications={[]} about={null} onStatus={() => {}} onRemove={() => {}} />);
    const heading = screen.getByRole('heading', { level: 1 });
    expect(heading).toHaveAttribute('tabindex', '-1');
  });
  test('Today\'s Doses buttons report the index and status', async () => {
    const onStatus = jest.fn();
    render(
      <PageContent
        page="Today's Doses"
        medications={[{ name: 'A', dose: '1', time: '8 AM', status: 'Upcoming' }]}
        onStatus={onStatus}
      />
    );
    await userEvent.click(screen.getByRole('button', { name: 'Mark A as taken' }));
    await userEvent.click(screen.getByRole('button', { name: 'Mark A as missed' }));
    expect(onStatus).toHaveBeenNthCalledWith(1, 0, 'Taken');
    expect(onStatus).toHaveBeenNthCalledWith(2, 0, 'Missed');
  });
});
