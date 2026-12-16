import { describe, expect, it } from 'vitest';
import { SEO_ROUTES, USE_CASE_PAGES } from '../../data/seoPages';
import { getRouteMeta, normalizePath } from '../seo';

describe('SEO routing & metadata', () => {
  it('normalizes trailing slashes cleanly', () => {
    expect(normalizePath('/')).toBe('/');
    expect(normalizePath('/huong-dan/')).toBe('/huong-dan');
    expect(normalizePath('/tinh-huong/di-nhau///')).toBe('/tinh-huong/di-nhau');
  });

  it('provides unique titles and descriptions for all 10 indexable routes', () => {
    expect(SEO_ROUTES).toHaveLength(10);
    const titles = new Set(SEO_ROUTES.map((r) => r.title));
    const descriptions = new Set(SEO_ROUTES.map((r) => r.description));
    expect(titles.size).toBe(SEO_ROUTES.length);
    expect(descriptions.size).toBe(SEO_ROUTES.length);
  });

  it('marks unknown routes as non-indexable 404 metadata', () => {
    const unknown = getRouteMeta('/trang-khong-ton-tai');
    expect(unknown.indexable).toBe(false);
    expect(unknown.title).toContain('404');
  });

  it('contains all 4 use-case pages with valid slugs', () => {
    expect(USE_CASE_PAGES.map((u) => u.slug)).toEqual([
      'di-nhau',
      'du-lich',
      'pickleball',
      'nha-tro',
    ]);
  });
});
