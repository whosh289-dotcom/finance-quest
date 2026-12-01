export const SITE_URL = 'https://finance-quest.pages.dev';
export const SITE_NAME = 'Finance Quest';

function upsertMeta(attr, key, content) {
  if (content == null) return;
  let el = document.head.querySelector(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function upsertLink(rel, href) {
  let el = document.head.querySelector(`link[rel="${rel}"]`);
  if (!el) {
    el = document.createElement('link');
    el.setAttribute('rel', rel);
    document.head.appendChild(el);
  }
  el.setAttribute('href', href);
}

/**
 * Update everything a crawler reads for the current route: title, description,
 * canonical, Open Graph/Twitter preview, robots directive and optional JSON-LD.
 * Keeps /results, /certificate and /verify out of the index (they are per-user).
 */
export function applyRouteSeo({ path = '/', title, description, robots, jsonLd }) {
  document.title = title;

  upsertMeta('name', 'description', description);
  upsertLink('canonical', `${SITE_URL}${path}`);
  upsertMeta('property', 'og:url', `${SITE_URL}${path}`);
  upsertMeta('property', 'og:title', title);
  upsertMeta('property', 'og:description', description);
  upsertMeta('name', 'twitter:title', title);
  upsertMeta('name', 'twitter:description', description);
  upsertMeta('name', 'robots', robots || 'index, follow, max-image-preview:large');

  const previous = document.getElementById('route-jsonld');
  if (previous) previous.remove();

  if (jsonLd) {
    const script = document.createElement('script');
    script.id = 'route-jsonld';
    script.type = 'application/ld+json';
    script.textContent = JSON.stringify(jsonLd);
    document.head.appendChild(script);
  }
}

export function breadcrumbSchema(trail) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: trail.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: `${SITE_URL}${item.path}`,
    })),
  };
}
