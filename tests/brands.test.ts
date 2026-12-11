// Kanallar: ONGORA / NEGA LAB videosi hech qachon PixelMind akkauntlariga avtomatik chiqmasligi kerak.
import { describe, expect, test } from 'vitest';
import * as C from '../src/core';

const NOW = Date.UTC(2026, 11, 11, 9);
const empty = () => C.emptyState(NOW);
const create = (s: C.State, brand: C.BrandId, extra: object = {}) => C.applyAction(s, { type: 'video.create', payload: { title: `Sinov ${brand}`, brand, ...extra } }, NOW) as C.Video;
const makeReady = (s: C.State, v: C.Video) => C.applyAction(s, { type: 'video.move', payload: { id: v.id, status: 'ready' } }, NOW);

describe('kanallar', () => {
  test('yangi video: standart PixelMind, mavzu va hashtag kanalga mos', () => {
    const s = empty();
    expect((C.applyAction(s, { type: 'video.create', payload: { title: 'x' } }, NOW) as C.Video).brand).toBe('pixelmind');
    const o = create(s, 'ongora', { topic: 'AI vositalari' });
    expect(C.brandOf('ongora').topics).toContain(o.topic);
    expect(o.script.hashtags).toContain('#ongora');
    expect(create(s, 'yoq' as C.BrandId).brand).toBe('pixelmind');
  });

  test('worker navbati, bot tasdig‘i va simulyatsiya boshqa kanalga tegmaydi', () => {
    for (const brand of ['ongora', 'negalab'] as const) {
      const s = empty();
      const v = create(s, brand);
      makeReady(s, v);
      const p = C.applyAction(s, { type: 'post.schedule', payload: { videoId: v.id, platform: 'instagram', scheduledAt: NOW - 1000 } }, NOW) as C.Post;
      expect(C.nextQueue(s, NOW)).toEqual([]);
      expect(C.upcomingQueue(s, NOW)).toMatchObject([{ brand, auto: false }]);
      expect(() => C.applyAction(s, { type: 'post.publishNow', payload: { postId: p.id } }, NOW)).toThrow(C.brandOf(brand).name);
      s.workspace.autoPublish = true;
      C.tick(s, NOW + C.DAY);
      expect(p.status).toBe('scheduled');
      expect(C.alerts(s, NOW).some((a) => a.action === 'manual' && a.videoId === v.id)).toBe(true);
      // o'zi joylab, havolasini kiritdi
      C.applyAction(s, { type: 'post.published', payload: { postId: p.id, url: 'https://instagram.com/reel/x' } }, NOW);
      expect(v.status).toBe('published');
    }
    const s = empty();
    const v = create(s, 'ongora');
    for (const c of C.CHECKLIST) if (c.id !== 'approved') C.applyAction(s, { type: 'video.check', payload: { id: v.id, key: c.id, value: true } }, NOW);
    expect(C.awaitingApproval(s)).toEqual([]);
  });

  test('rejasi bor videoning kanali almashmaydi; rejasizida mavzu ham moslanadi', () => {
    const s = empty();
    const v = create(s, 'ongora');
    C.applyAction(s, { type: 'video.update', payload: { id: v.id, patch: { brand: 'negalab' } } }, NOW);
    expect(v.brand).toBe('negalab');
    expect(C.brandOf('negalab').topics).toContain(v.topic);
    expect(v.script.hashtags).toBe('#negalab');
    C.applyAction(s, { type: 'post.schedule', payload: { videoId: v.id, platform: 'instagram', scheduledAt: NOW + C.DAY } }, NOW);
    expect(() => C.applyAction(s, { type: 'video.update', payload: { id: v.id, patch: { brand: 'pixelmind' } } }, NOW)).toThrow();
    expect(v.brand).toBe('negalab');
  });

  test('kanal ko‘rinishi: faqat o‘z videolari va akkauntlari; obunachilar aralashmaydi', () => {
    const s = C.seed(NOW);
    const o = C.scopeState(s, 'ongora');
    expect(o.videos.length).toBeGreaterThan(0);
    expect(o.videos.every((v) => v.brand === 'ongora')).toBe(true);
    expect(o.platforms.every((p) => !p.connected && p.brand === 'ongora')).toBe(true);
    expect(C.followersAt(o, 'instagram', NOW)).toBe(0);
    expect(C.forecast(s, NOW, o.videos[0], 'instagram', NOW + C.DAY)).toBeNull();
    const before = C.followersAt(s, 'instagram', NOW);
    const v = o.videos.find((x) => x.posts.length)!;
    C.applyAction(s, { type: 'post.published', payload: { postId: v.posts[0].id, publishedAt: NOW - C.DAY } }, NOW);
    C.applyAction(s, { type: 'post.stats', payload: { postId: v.posts[0].id, stats: { subs: 500, views: 9000 } } }, NOW);
    expect(C.followersAt(s, 'instagram', NOW)).toBe(before);
    expect(C.scopeState(s, 'all')).toBe(s);
  });

  test('kanalsiz saqlangan eski holat PixelMind bo‘lib ochiladi', () => {
    const s = empty();
    const v = create(s, 'pixelmind');
    delete (v as { brand?: string }).brand;
    C.tick(s, NOW);
    expect(v.brand).toBe('pixelmind');
  });
});
