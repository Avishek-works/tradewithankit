import { SITE } from '../config/site';
import { OWN_PROFILES } from '../config/links';
import { FOUNDER } from '../config/founder';

/** JSON for a <script> block: "<" is escaped so no text can close the tag. */
export const ldJson = (o: object) => JSON.stringify(o).replace(/</g, '\\u003c');

export function absolute(path: string, site: URL | undefined): string {
  return new URL(path, site ?? 'https://tradewithankit.example').toString().replace(/\/$/, '') || '/';
}

export function organizationLd(site: URL | undefined) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    '@id': `${absolute('/', site)}#organization`,
    name: SITE.name,
    alternateName: SITE.shortName,
    url: absolute('/', site),
    logo: absolute('/icon-512.png', site),
    sameAs: OWN_PROFILES,
    founder: { '@type': 'Person', name: FOUNDER.name },
  };
}

export function websiteLd(site: URL | undefined) {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    '@id': `${absolute('/', site)}#website`,
    name: SITE.name,
    alternateName: SITE.shortName,
    url: absolute('/', site),
    inLanguage: SITE.lang,
    publisher: { '@id': `${absolute('/', site)}#organization` },
  };
}

export function breadcrumbLd(items: { name: string; path: string }[], site: URL | undefined) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((it, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: it.name,
      item: absolute(it.path, site),
    })),
  };
}

export function faqLd(faqs: { q: string; a: string }[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map((f) => ({
      '@type': 'Question',
      name: f.q,
      acceptedAnswer: { '@type': 'Answer', text: f.a },
    })),
  };
}
