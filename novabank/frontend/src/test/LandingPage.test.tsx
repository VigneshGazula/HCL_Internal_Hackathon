import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { AuthProvider } from '../context/AuthContext';
import { LandingPage } from '../pages/LandingPage';

describe('LandingPage', () => {
  it('renders all three card tiers and primary actions', () => {
    render(
      <AuthProvider>
        <MemoryRouter>
          <LandingPage />
        </MemoryRouter>
      </AuthProvider>,
    );

    expect(screen.getAllByText(/NovaBank VISA/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/NovaBank GOLD/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/NovaBank PLATINUM/i).length).toBeGreaterThan(0);
    expect(screen.getByRole('link', { name: /Apply Now/i })).toBeInTheDocument();
  });
});
