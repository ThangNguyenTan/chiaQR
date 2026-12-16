import { findSeoRoute, type SeoRouteMeta } from '../data/seoPages';

export function normalizePath(pathname: string): string {
  if (!pathname) return '/';
  const cleaned = pathname.replace(/\/+$/, '');
  return cleaned || '/';
}

export function getRouteMeta(pathname: string): SeoRouteMeta {
  const normalized = normalizePath(pathname);
  const found = findSeoRoute(normalized);
  if (found) return found;

  if (normalized === '/dang-nhap') {
    return {
      path: '/dang-nhap',
      title: 'Đăng nhập & Đồng bộ tài khoản | ChiaQR',
      description:
        'Đăng nhập ChiaQR bằng Google hoặc Email để đồng bộ lịch sử phòng chia tiền, đội cố định và tài khoản VietQR lên PostgreSQL.',
      heading: 'Đăng nhập ChiaQR',
      indexable: false,
    };
  }

  return {
    path: normalized,
    title: 'Không tìm thấy trang (404) | ChiaQR',
    description: 'Trang bạn đang tìm không tồn tại hoặc đã được chuyển sang địa chỉ mới.',
    heading: 'Không tìm thấy trang',
    indexable: false,
  };
}

function upsertMeta(attr: 'name' | 'property', key: string, content: string): void {
  if (typeof document === 'undefined') return;
  let el = document.querySelector(`meta[${attr}="${key}"]`) as HTMLMetaElement | null;
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function upsertCanonical(url: string): void {
  if (typeof document === 'undefined') return;
  let link = document.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
  if (!link) {
    link = document.createElement('link');
    link.setAttribute('rel', 'canonical');
    document.head.appendChild(link);
  }
  link.setAttribute('href', url);
}

export function applyRouteSeo(pathname: string): void {
  if (typeof document === 'undefined') return;
  const meta = getRouteMeta(pathname);
  const origin = typeof window !== 'undefined' ? window.location.origin : 'https://chiaqr.vn';
  const canonicalUrl = `${origin}${meta.path}`;

  document.title = meta.title;
  upsertMeta('name', 'description', meta.description);
  upsertMeta('name', 'robots', meta.indexable ? 'index, follow' : 'noindex, follow');
  upsertMeta('property', 'og:title', meta.title);
  upsertMeta('property', 'og:description', meta.description);
  upsertMeta('property', 'og:url', canonicalUrl);
  upsertCanonical(canonicalUrl);
}
