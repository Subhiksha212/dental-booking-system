import { render, screen, fireEvent } from '@testing-library/react';
import App from './App';

describe('Existing Patient Portal UI & Validation', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  test('renders existing patient login screen without DOM classname warnings', () => {
    const errorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
    render(<App />);
    expect(screen.getByText(/Patient Login/i)).toBeInTheDocument();
    const classnameWarnings = errorSpy.mock.calls.filter((args) =>
      args.some((a) => typeof a === 'string' && a.includes('classname'))
    );
    expect(classnameWarnings).toHaveLength(0);
    errorSpy.mockRestore();
  });

  test('displays error state when patient login fails', async () => {
    const origFetch = global.fetch;
    global.fetch = jest.fn().mockResolvedValue({
      ok: false,
      status: 401,
      json: async () => ({ success: false, message: 'Invalid patient credentials' }),
    });

    try {
      render(<App />);
      const inputs = screen.getAllByRole('textbox');
      fireEvent.change(inputs[0], { target: { value: 'pat1@test.local' } });
      const pwInput = document.querySelector('input[type="password"]');
      if (pwInput) fireEvent.change(pwInput, { target: { value: 'wrongpass' } });
      fireEvent.click(screen.getByRole('button', { name: /login/i }));

      const msg = await screen.findByText(/Invalid patient credentials|Login failed/i);
      expect(msg).toBeInTheDocument();
    } finally {
      global.fetch = origFetch;
    }
  });
});
