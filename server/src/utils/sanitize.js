import sanitizeHtml from 'sanitize-html';

const ALLOWED_TAGS = [
  'h1',
  'h2',
  'h3',
  'h4',
  'h5',
  'h6',
  'p',
  'br',
  'hr',
  'ul',
  'ol',
  'li',
  'blockquote',
  'pre',
  'code',
  'strong',
  'b',
  'em',
  'i',
  'u',
  's',
  'strike',
  'a',
  'img',
  'table',
  'thead',
  'tbody',
  'tr',
  'th',
  'td',
  'figure',
  'figcaption',
  'div',
  'span',
];

export function sanitizeRichHtml(dirty = '') {
  if (!dirty) return '';
  return sanitizeHtml(dirty, {
    allowedTags: ALLOWED_TAGS,
    allowedAttributes: {
      a: ['href', 'title', 'target', 'rel', 'data-affiliate', 'data-placement'],
      img: ['src', 'alt', 'title', 'width', 'height', 'loading'],
      code: ['class'],
      pre: ['class'],
      th: ['colspan', 'rowspan', 'style'],
      td: ['colspan', 'rowspan', 'style'],
      h2: ['id'],
      h3: ['id'],
      h4: ['id'],
      div: ['class'],
      span: ['class'],
      p: ['class'],
    },
    allowedSchemes: ['http', 'https', 'mailto'],
    allowProtocolRelative: false,
    transformTags: {
      a: (tagName, attribs) => {
        const href = attribs.href || '';
        const isExternal = /^https?:\/\//i.test(href);
        const isAffiliate = href.startsWith('/go/');
        let rel = attribs.rel || '';
        if (isAffiliate) {
          rel = 'sponsored noopener noreferrer';
        } else if (isExternal && attribs.target === '_blank') {
          rel = 'noopener noreferrer';
        }
        return {
          tagName,
          attribs: {
            ...attribs,
            ...(rel ? { rel } : {}),
          },
        };
      },
    },
  });
}

export function calculateReadingTime(html = '') {
  const plain = sanitizeHtml(html || '', { allowedTags: [], allowedAttributes: {} });
  const words = plain.trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.ceil(words / 220));
}

export function escapeHtml(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
