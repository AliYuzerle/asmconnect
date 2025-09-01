import { render, screen, fireEvent } from '@testing-library/react';
import Login from './Login';

test('Login form renders and submits', () => {
  const onLogin = jest.fn();
  render(<Login onLogin={onLogin} />);
  expect(screen.getByPlaceholderText('E-posta')).toBeInTheDocument();
  expect(screen.getByPlaceholderText('Şifre')).toBeInTheDocument();
  fireEvent.change(screen.getByPlaceholderText('E-posta'), { target: { value: 'test@example.com' } });
  fireEvent.change(screen.getByPlaceholderText('Şifre'), { target: { value: 'password123' } });
  fireEvent.click(screen.getByText('Giriş Yap'));
}); 