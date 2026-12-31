const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Returns an error message, or null when the registration form is fine
function registrationError({ username, email, password }) {
  if (![username, email, password].every((v) => typeof v === 'string' && v.trim())) {
    return 'Username, email and password are required';
  }
  const name = username.trim();
  if (name.length < 3 || name.length > 50) return 'Username must be 3 to 50 characters';
  if (email.trim().length > 120 || !EMAIL.test(email.trim())) return 'Please enter a valid email address';
  if (password.length < 6) return 'Password must be at least 6 characters';
  return null;
}

// Trims tags, drops empty ones and duplicates, and keeps at most 10
function cleanTags(tags) {
  if (!Array.isArray(tags)) return [];
  const trimmed = tags.filter((t) => typeof t === 'string').map((t) => t.trim().slice(0, 30));
  return [...new Set(trimmed.filter(Boolean))].slice(0, 10);
}

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

module.exports = { registrationError, cleanTags, escapeRegex };
