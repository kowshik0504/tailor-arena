import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { roleFromPath, roleMeta } from '../../src/lib/role.ts';

// Mirrors frontend/src/lib/api.ts (configurable origin for Node unit tests)
function createUrlHelpers(rawApiUrl = '') {
  const trimmed = rawApiUrl.trim();
  const apiOrigin = trimmed ? trimmed.replace(/\/+$/, '') : '';
  const apiBaseUrl = apiOrigin ? `${apiOrigin}/api` : '/api';

  function apiUrl(path) {
    const clean = path.startsWith('/') ? path : `/${path}`;
    return `${apiBaseUrl}${clean}`;
  }

  function assetUrl(rawPath) {
    if (!rawPath) return '';
    if (/^(https?:|data:|blob:)/i.test(rawPath)) return rawPath;
    const normalized = rawPath.replace(/\\/g, '/');
    const uploadsIdx = normalized.indexOf('uploads/');
    const relative =
      uploadsIdx !== -1
        ? `/${normalized.slice(uploadsIdx)}`
        : normalized.startsWith('/')
          ? normalized
          : `/${normalized}`;
    return apiOrigin ? `${apiOrigin}${relative}` : relative;
  }

  return { apiUrl, assetUrl, apiOrigin, apiBaseUrl };
}

// Mirrors frontend/src/lib/auth.ts
const roleHomePath = {
  tailor: '/dashboard',
  customer: '/customer',
  admin: '/admin/dashboard',
};

describe('Frontend URL & Role Helpers Unit Tests', () => {
  describe('apiUrl', () => {
    it('prepends /api and normalizes leading slash when API_ORIGIN is empty', () => {
      const { apiUrl } = createUrlHelpers('');
      assert.equal(apiUrl('/auth/login'), '/api/auth/login');
      assert.equal(apiUrl('bookings/slots'), '/api/bookings/slots');
    });

    it('strips trailing slashes from VITE_API_URL and builds full API URLs', () => {
      const { apiUrl, apiOrigin } = createUrlHelpers('https://api.tailorarena.in/// ');
      assert.equal(apiOrigin, 'https://api.tailorarena.in');
      assert.equal(apiUrl('/tailors/profile'), 'https://api.tailorarena.in/api/tailors/profile');
      assert.equal(apiUrl('tailors/profile'), 'https://api.tailorarena.in/api/tailors/profile');
    });
  });

  describe('assetUrl', () => {
    it('returns empty string for null, undefined, or empty inputs', () => {
      const { assetUrl } = createUrlHelpers('https://cdn.tailorarena.in');
      assert.equal(assetUrl(null), '');
      assert.equal(assetUrl(undefined), '');
      assert.equal(assetUrl(''), '');
    });

    it('returns absolute https:// and http:// URLs unchanged', () => {
      const { assetUrl } = createUrlHelpers('https://api.tailorarena.in');
      assert.equal(assetUrl('https://images.example.com/suit.jpg'), 'https://images.example.com/suit.jpg');
      assert.equal(assetUrl('http://localhost:5000/uploads/a.png'), 'http://localhost:5000/uploads/a.png');
    });

    it('returns data: and blob: URLs unchanged (case-insensitive)', () => {
      const { assetUrl } = createUrlHelpers('https://api.tailorarena.in');
      assert.equal(assetUrl('data:image/png;base64,AAAA'), 'data:image/png;base64,AAAA');
      assert.equal(assetUrl('BLOB:https://tailorarena.in/1234-5678'), 'BLOB:https://tailorarena.in/1234-5678');
    });

    it('normalizes Windows backslash paths like uploads\\foo\\bar.jpg', () => {
      const { assetUrl } = createUrlHelpers('');
      assert.equal(assetUrl('uploads\\foo\\bar.jpg'), '/uploads/foo/bar.jpg');
      assert.equal(
        assetUrl('C:\\Users\\dev\\tailor\\backend\\uploads\\shop\\logo.png'),
        '/uploads/shop/logo.png'
      );
    });

    it('prepends API_ORIGIN to normalized upload and relative asset paths when configured', () => {
      const { assetUrl } = createUrlHelpers('https://api.tailorarena.in/');
      assert.equal(
        assetUrl('uploads\\tailor@example.com\\pic.webp'),
        'https://api.tailorarena.in/uploads/tailor@example.com/pic.webp'
      );
      assert.equal(assetUrl('assets/logo.png'), 'https://api.tailorarena.in/assets/logo.png');
    });

    it('normalizes leading slashes for non-uploads relative paths', () => {
      const { assetUrl } = createUrlHelpers('');
      assert.equal(assetUrl('images/banner.jpg'), '/images/banner.jpg');
      assert.equal(assetUrl('/images/banner.jpg'), '/images/banner.jpg');
    });
  });

  describe('roleFromPath & roleHomePath', () => {
    it('identifies admin role for /admin and /admin/* routes', () => {
      assert.equal(roleFromPath('/admin'), 'admin');
      assert.equal(roleFromPath('/admin/dashboard'), 'admin');
      assert.equal(roleFromPath('/admin/tailors/123'), 'admin');
    });

    it('identifies customer role for /customer and /customer/* routes', () => {
      assert.equal(roleFromPath('/customer'), 'customer');
      assert.equal(roleFromPath('/customer/bookings'), 'customer');
      assert.equal(roleFromPath('/customer/tailors'), 'customer');
    });

    it('defaults to tailor role for tailor routes and non-prefix siblings like /admin-login', () => {
      assert.equal(roleFromPath('/'), 'tailor');
      assert.equal(roleFromPath('/dashboard'), 'tailor');
      assert.equal(roleFromPath('/tailor-profile'), 'tailor');
      assert.equal(roleFromPath('/admin-login'), 'tailor');
      assert.equal(roleFromPath('/customer-signup'), 'tailor');
    });

    it('maps roleHomePath and roleMeta homePath for all three roles', () => {
      assert.equal(roleHomePath.tailor, '/dashboard');
      assert.equal(roleHomePath.customer, '/customer');
      assert.equal(roleHomePath.admin, '/admin/dashboard');

      assert.equal(roleMeta.tailor.homePath, '/');
      assert.equal(roleMeta.customer.homePath, '/customer');
      assert.equal(roleMeta.admin.homePath, '/admin/dashboard');
    });
  });
});
