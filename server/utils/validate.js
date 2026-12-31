const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function usernameError(username) {
  const length = typeof username === 'string' ? username.trim().length : 0;
  return length < 3 || length > 50 ? 'Username must be 3 to 50 characters' : null;
}

function passwordError(password) {
  return typeof password !== 'string' || password.length < 6 ? 'Password must be at least 6 characters' : null;
}

// Returns an error message, or null when the registration form is fine
function registrationError({ username, email, password }) {
  if (![username, email, password].every((v) => typeof v === 'string' && v.trim())) {
    return 'Username, email and password are required';
  }
  if (email.trim().length > 120 || !EMAIL.test(email.trim())) return 'Please enter a valid email address';
  return usernameError(username) || passwordError(password);
}

// Trims tags, drops empty ones and duplicates, and keeps at most 10
function cleanTags(tags) {
  if (typeof tags === 'string') {
    try {
      tags = JSON.parse(tags); // forms with a cover image send the list as JSON text
    } catch {
      return [];
    }
  }
  if (!Array.isArray(tags)) return [];
  const trimmed = tags.filter((t) => typeof t === 'string').map((t) => t.trim().slice(0, 30));
  return [...new Set(trimmed.filter(Boolean))].slice(0, 10);
}

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

module.exports = { registrationError, usernameError, passwordError, cleanTags, escapeRegex };
