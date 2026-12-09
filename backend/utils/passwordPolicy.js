/**
 * Enforce baseline password strength for newly created/reset accounts:
 * minimum 8 characters, containing at least one letter and one digit.
 */
const validatePassword = (password) => {
  if (typeof password !== 'string' || password.length < 8) {
    return 'Password must be at least 8 characters long';
  }
  if (!/[A-Za-z]/.test(password) || !/[0-9]/.test(password)) {
    return 'Password must include both letters and numbers';
  }
  return null;
};

module.exports = { validatePassword };
