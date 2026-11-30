import test from 'node:test';
import assert from 'node:assert/strict';

import { LikeSync } from '../plugin/likes.js';

const track = (over = {}) => ({
  id: 'song-1',
  source: 'qqmusic',
  title: '测试歌曲',
  artist: '测试歌手',
  album: '测试专辑',
  duration: 180,
  ...over,
});

const snap = (liked, over = {}) => ({ playing: true, liked, track: track(over) });

const meta = { title: '测试歌曲', artist: '测试歌手', album: '测试专辑', duration: 180 };

test('连续两次喜欢才同步，成功一次后不重复', () => {
  const lk = new LikeSync();
  assert.equal(lk.observe(snap(true)), null, '第一眼看到喜欢先观察，防回滚');
  assert.deepEqual(lk.observe(snap(true)), { kind: 'love', track: meta });
  lk.markSynced('love');
  assert.equal(lk.observe(snap(true)), null, '同一首歌不重复 love');
});

test('上报失败后下次轮询还会再试', () => {
  const lk = new LikeSync();
  lk.observe(snap(true));
  assert.equal(lk.observe(snap(true)).kind, 'love');
  // 没有 markSynced，相当于接口失败
  assert.equal(lk.observe(snap(true)).kind, 'love');
});

test('乐观点亮后回滚不会误报', () => {
  const lk = new LikeSync({ unlove: true });
  assert.equal(lk.observe(snap(true)), null);
  assert.equal(lk.observe(snap(false)), null, '还没上报过喜欢，不用撤销');
});

test('取消喜欢时撤销（开启同步取消）', () => {
  const lk = new LikeSync({ unlove: true });
  lk.observe(snap(true));
  lk.observe(snap(true));
  lk.markSynced('love');
  assert.deepEqual(lk.observe(snap(false)), { kind: 'unlove', track: meta });
  lk.markSynced('unlove');
  assert.equal(lk.observe(snap(false)), null, '撤销成功后不重复');
});

test('关闭同步取消时不调用 unlove', () => {
  const lk = new LikeSync({ unlove: false });
  lk.observe(snap(true));
  lk.observe(snap(true));
  lk.markSynced('love');
  assert.equal(lk.observe(snap(false)), null);
});

test('取消后重新喜欢会再次同步', () => {
  const lk = new LikeSync({ unlove: true });
  lk.observe(snap(true));
  lk.observe(snap(true));
  lk.markSynced('love');
  lk.observe(snap(false));
  lk.markSynced('unlove');
  assert.equal(lk.observe(snap(true)), null);
  assert.equal(lk.observe(snap(true)).kind, 'love');
});

test('换歌后按新歌重新判断', () => {
  const lk = new LikeSync();
  lk.observe(snap(true));
  assert.equal(lk.observe(snap(true)).kind, 'love');
  lk.markSynced('love');
  assert.equal(lk.observe(snap(true, { id: 'song-2' })), null);
  assert.equal(lk.observe(snap(true, { id: 'song-2' })).kind, 'love');
});

test('快照没有 liked 字段时忽略并清掉旧状态', () => {
  const lk = new LikeSync();
  lk.observe(snap(true));
  assert.equal(lk.observe({ playing: true, track: track() }), null);
  // 重新出现后要重新攒两次，不能沿用上一首的计数
  assert.equal(lk.observe(snap(true)), null);
  assert.equal(lk.observe(snap(true)).kind, 'love');
});
