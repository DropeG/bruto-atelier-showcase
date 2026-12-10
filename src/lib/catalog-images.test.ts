import { describe, expect, it } from 'vitest';
import { buildShopifyCdnUrl, catalogImageProps, isShopifyCdnUrl } from './catalog-images';

describe('catalogImageProps — Shopify CDN responsive transforms', () => {
  it('detects cdn.shopify.com URLs and preserves existing query parameters', () => {
    const url = 'https://cdn.shopify.com/s/files/1/0812/3456/7890/files/cuoro-foto.jpg?v=1712345678';
    expect(isShopifyCdnUrl(url)).toBe(true);
    expect(isShopifyCdnUrl('/images/shopify-demo/accesorios/tabaquera-fondo-blanco.webp')).toBe(false);

    const resized = buildShopifyCdnUrl(url, 800);
    expect(resized).toBe('https://cdn.shopify.com/s/files/1/0812/3456/7890/files/cuoro-foto.jpg?v=1712345678&width=800');
  });

  it('generates responsive src and srcSet (480w, 800w, 1200w, 1600w) for high-res Shopify CDN images', () => {
    const url = 'https://cdn.shopify.com/s/files/1/0812/3456/7890/files/tabaquera-new.png?v=99';
    const props = catalogImageProps(url, '(max-width: 700px) 44vw, 28vw', { width: 4000, height: 3000 });

    expect(props.src).toBe('https://cdn.shopify.com/s/files/1/0812/3456/7890/files/tabaquera-new.png?v=99&width=800');
    expect(props.sizes).toBe('(max-width: 700px) 44vw, 28vw');
    expect(props.width).toBe(4000);
    expect(props.height).toBe(3000);
    expect(props.srcSet).toContain('width=480 480w');
    expect(props.srcSet).toContain('width=800 800w');
    expect(props.srcSet).toContain('width=1200 1200w');
    expect(props.srcSet).toContain('width=1600 1600w');
  });

  it('does not request widths larger than the intrinsic image width', () => {
    const url = 'https://cdn.shopify.com/s/files/1/0812/3456/7890/files/small.jpg';
    const props = catalogImageProps(url, '50vw', { width: 900, height: 900 });

    expect(props.srcSet).toContain('width=480 480w');
    expect(props.srcSet).toContain('width=800 800w');
    expect(props.srcSet).toContain('width=900 900w');
    expect(props.srcSet).not.toContain('1200w');
    expect(props.srcSet).not.toContain('1600w');
  });

  it('keeps local manifest behavior unchanged and passes unknown external URLs through untouched', () => {
    const localProps = catalogImageProps('/images/shopify-demo/accesorios/tabaquera-fondo-blanco.webp', '30vw');
    expect(localProps.src).toContain('/images/catalog-optimized/');
    expect(localProps.srcSet).toContain('480w');

    const external = catalogImageProps('https://example.com/photo.jpg', '30vw');
    expect(external).toEqual({ src: 'https://example.com/photo.jpg' });
  });
});
