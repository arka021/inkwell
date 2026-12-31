const sanitizeHtml = require('sanitize-html');

// Keeps only the formatting the story editor offers; scripts, styles and events are dropped
const cleanHtml = (html) =>
  sanitizeHtml(html, {
    allowedTags: ['p', 'h2', 'h3', 'strong', 'em', 's', 'u', 'a', 'ul', 'ol', 'li', 'blockquote', 'pre', 'code', 'br', 'hr'],
    allowedAttributes: { a: ['href', 'target', 'rel'] },
    allowedSchemes: ['http', 'https', 'mailto'],
    allowProtocolRelative: false,
    transformTags: {
      a: (tagName, { href }) => ({ tagName, attribs: { ...(href && { href }), target: '_blank', rel: 'noopener noreferrer nofollow' } }),
    },
  });

// Plain text version, used for search, previews and reading time
const htmlToText = (html) =>
  sanitizeHtml(html.replace(/<br\s*\/?>|<\/(p|h2|h3|li|blockquote|pre)>/g, '$&\n'), { allowedTags: [], allowedAttributes: {} })
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, '&')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

module.exports = { cleanHtml, htmlToText };
