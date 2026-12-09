import { render, screen, fireEvent } from '@testing-library/react';
import App from './App';

const encodeJwt = (payload) => {
  const header = btoa(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const body = btoa(JSON.stringify(payload));
  return `${header}.${body}.sig`;
};

describe('Dental Booking System — Core UI & Role Routing', () => {
  beforeEach(() => {
    localStorage.clear();
    window.history.pushState({}, '', '/');
  });

  test('renders dental hospital home navigation links', () => {
    render(<App />);
    expect(screen.getByText(/Department of Dentistry/i)).toBeInTheDocument();
    expect(screen.getAllByText(/Home/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/LOGIN/i).length).toBeGreaterThan(0);
  });

  test('redirects protected dashboard routes to /login when token is missing, expired, or only spoofed in localStorage', () => {
    const protectedRoutes = [
      '/hod-dashboard',
      '/doctor-dashboard',
      '/junior-dashboard',
      '/intermediate-dashboard',
      '/xray-dashboard',
    ];

    for (const path of protectedRoutes) {
      localStorage.clear();
      localStorage.setItem('userRole', 'hod'); // spoofed without JWT
      window.history.pushState({}, '', path);
      render(<App />);
      expect(window.location.pathname).toBe('/login');
    }

    // Expired JWT redirects to /login and clears storage
    localStorage.setItem('authToken', encodeJwt({ role: 'doctor', exp: Math.floor(Date.now() / 1000) - 60 }));
    window.history.pushState({}, '', '/doctor-dashboard');
    render(<App />);
    expect(window.location.pathname).toBe('/login');
  });

  test('renders /login and /signup forms cleanly', () => {
    window.history.pushState({}, '', '/login');
    const { unmount } = render(<App />);
    expect(screen.getByPlaceholderText(/Email/i)).toBeInTheDocument();
    expect(screen.getByPlaceholderText(/Password/i)).toBeInTheDocument();
    unmount();

    window.history.pushState({}, '', '/signup');
    render(<App />);
    expect(screen.getAllByText(/Sign Up/i).length).toBeGreaterThan(0);
    expect(screen.getByPlaceholderText(/First Name \*/i)).toBeInTheDocument();
  });

  test('validates /login error state on invalid credentials', async () => {
    const origFetch = global.fetch;
    global.fetch = jest.fn().mockResolvedValue({
      ok: false,
      status: 401,
      json: async () => ({ success: false, message: 'Invalid credentials' }),
    });

    try {
      window.history.pushState({}, '', '/login');
      render(<App />);
      fireEvent.change(screen.getByPlaceholderText(/Email/i), { target: { value: 'bad@test.local' } });
      fireEvent.change(screen.getByPlaceholderText(/Password/i), { target: { value: 'Wrong123' } });
      const loginBtns = screen.getAllByRole('button', { name: /login/i });
      fireEvent.click(loginBtns[loginBtns.length - 1]);

      const errMsg = await screen.findByText(/Invalid credentials/i);
      expect(errMsg).toBeInTheDocument();
    } finally {
      global.fetch = origFetch;
    }
  });
});
