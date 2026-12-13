export function getPostPath(post) {
  if (!post) return '/blog';
  const prefix =
    post.type === 'review' ? 'reviews' : post.type === 'guide' ? 'guides' : 'blog';
  return `/${prefix}/${post.slug}`;
}

export function buildAffiliateUrl(
  slug,
  { market = 'us', placement = 'card', offer = '', plan = '', path = '/' } = {}
) {
  if (!slug) return '/compare';
  const params = new URLSearchParams();
  params.set('market', market);
  if (placement) params.set('placement', placement);
  if (offer) params.set('offer', offer);
  if (plan) params.set('plan', plan);
  if (path) params.set('path', path);
  return `/go/${slug}?${params.toString()}`;
}

export function formatDate(value) {
  if (!value) return '';
  try {
    return new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    }).format(new Date(value));
  } catch {
    return '';
  }
}

export function formatMoney(amount, symbol = '$') {
  const num = Number(amount || 0);
  if (symbol === '₹') {
    return `${symbol}${Math.round(num).toLocaleString('en-IN')}`;
  }
  return `${symbol}${num.toFixed(2)}`;
}

export function extractTocAndInjectIds(html = '') {
  if (!html) return { processedHtml: '', headings: [] };
  const headings = [];
  let idx = 0;

  const processedHtml = html.replace(
    /<(h[23])([^>]*)>([\s\S]*?)<\/\1>/gi,
    (_full, tag, attrs, inner) => {
      const text = inner.replace(/<[^>]+>/g, '').trim();
      const baseSlug = text
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '');
      idx += 1;
      const id = `${baseSlug || 'section'}-${idx}`;
      headings.push({
        id,
        level: tag.toLowerCase() === 'h3' ? 3 : 2,
        text,
      });
      const cleanAttrs = attrs.replace(/\sid=["'][^"']*["']/i, '');
      return `<${tag}${cleanAttrs} id="${id}">${inner}</${tag}>`;
    }
  );

  return { processedHtml, headings };
}

export function slugifyText(input = '') {
  return String(input)
    .toLowerCase()
    .trim()
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}
