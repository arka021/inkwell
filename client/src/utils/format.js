export function timeAgo(date) {
  const s = Math.floor((Date.now() - new Date(date)) / 1000);
  if (s < 60) return 'Just now';
  if (s < 3600) return `${Math.floor(s / 60)}m`;
  if (s < 86400) return `${Math.floor(s / 3600)}h`;
  if (s < 604800) return `${Math.floor(s / 86400)}d`;
  return new Date(date).toLocaleDateString();
}

export const longDate = (date) =>
  new Date(date).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });

export const clockTime = (date) =>
  new Date(date).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });

export const readingTime = (text) => `${Math.max(1, Math.round(text.trim().split(/\s+/).length / 200))} min read`;

export const count = (n, word) => `${n} ${n === 1 ? word : `${word}s`}`;

export const IMAGE_TYPES = 'image/jpeg,image/png,image/gif,image/webp';

// Returns a message when the picked file cannot be used, otherwise an empty string
export const imageError = (file) => {
  if (!IMAGE_TYPES.split(',').includes(file.type)) return 'Only JPG, PNG, GIF or WEBP images are allowed';
  return file.size > 5 * 1024 * 1024 ? 'Image must be 5 MB or smaller' : '';
};
