import { MemoryRouter } from 'react-router-dom';
import { render, screen, fireEvent } from '@testing-library/react';
import { MotionConfig } from 'framer-motion';
import { DemoStoreProvider } from '../context/DemoStoreContext';
import { AppRoutes } from '../App';
import { getDaysUntil } from '../pages/DashboardPage';

function renderAt(route: string) {
  return render(
    <MotionConfig reducedMotion="always">
      <DemoStoreProvider>
        <MemoryRouter initialEntries={[route]}>
          <AppRoutes />
        </MemoryRouter>
      </DemoStoreProvider>
    </MotionConfig>
  );
}

describe('GIFTORA Phase 1 Frontend', () => {
  it('renders the Landing Page with brand title and primary CTA', () => {
    renderAt('/');
    expect(screen.getAllByText(/GIFTORA/i).length).toBeGreaterThan(0);
    expect(
      screen.getAllByRole('button', { name: /Create Your Christmas Event/i }).length
    ).toBeGreaterThan(0);
  });

  it('renders Dashboard with demo banner and sample events', () => {
    renderAt('/dashboard');
    expect(screen.getByText(/Season’s Greetings/i)).toBeInTheDocument();
    expect(screen.getAllByText(/Winter Hearth Secret Santa/i).length).toBeGreaterThan(0);
  });

  it('validates Create Event form and creates a local event', () => {
    renderAt('/events/create');
    fireEvent.click(screen.getByRole('button', { name: /Create Event/i }));
    expect(screen.getByRole('alert')).toHaveTextContent(/Please provide an event name/i);

    fireEvent.change(screen.getByLabelText(/Event Name/i), {
      target: { value: 'Yule Lantern Swap' },
    });
    fireEvent.change(screen.getByLabelText(/Description/i), {
      target: { value: 'Cozy neighborhood winter exchange.' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Create Event/i }));
    expect(screen.getByText(/Event Created/i)).toBeInTheDocument();
  });

  it('allows adding a wishlist item in local demo state', () => {
    renderAt('/wishlist');
    fireEvent.change(screen.getByLabelText(/Gift Title/i), {
      target: { value: 'Spiced Chestnut Candle' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Add to Wishlist/i }));
    expect(screen.getByText('Spiced Chestnut Candle')).toBeInTheDocument();
  });

  it('shows honest unmatched state on Reveal before matching is run', () => {
    renderAt('/reveal');
    expect(screen.getByText(/Local Privacy Notice/i)).toBeInTheDocument();
    expect(screen.getByText(/Matching Hasn’t Been Run Yet/i)).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /Go to Event Matching/i })
    ).toBeInTheDocument();
  });

  it('renders Secret Christmas Constellation without exposing assignments', () => {
    renderAt('/constellation');
    expect(screen.getByText(/Secret Christmas Constellation/i)).toBeInTheDocument();
    expect(screen.getByText(/Zero Assignment Exposure/i)).toBeInTheDocument();
  });

  it('renders Gift Detective with curated matching messaging', () => {
    renderAt('/gift-detective');
    expect(screen.getByText(/Santa’s Investigation Room/i)).toBeInTheDocument();
    expect(
      screen.getByText(/Thoughtfully matched gift ideas based on interests, preferences and budget\./i)
    ).toBeInTheDocument();
    expect(screen.queryByText(/No Live AI API Connected/i)).not.toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /Score Gift Ideas/i })
    ).toBeInTheDocument();
  });

  it('renders Advent Calendar and opens an unlocked door', () => {
    renderAt('/advent-calendar');
    const door10 = screen.getByRole('button', { name: /Open Day 10/i });
    fireEvent.click(door10);
    expect(screen.getByText(/Memory Box/i)).toBeInTheDocument();
  });

  it('renders 404 page for unknown routes', () => {
    renderAt('/nonexistent-path');
    expect(screen.getByText('404')).toBeInTheDocument();
  });

  it('computes exact calendar days remaining without off-by-one errors', () => {
    const ref = new Date(2026, 11, 18, 22, 15); // Dec 18, 2026 at 10:15 PM local
    expect(getDaysUntil('2026-12-24', ref)).toBe(6);
    expect(getDaysUntil('2026-12-18', ref)).toBe(0);
    expect(getDaysUntil('2025-12-25', ref)).toBe(0);
  });
});
