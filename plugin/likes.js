// 喜欢同步状态机：把「当前曲目的红心」换算成 love / unlove 事件。
// 这里不联网，方便单独测试。

function keyOf(track) {
  const id = track.id ? `${track.source || ''}:${track.id}` : '';
  return id || `${track.artist || ''}\u0000${track.title || ''}`;
}

export class LikeSync {
  constructor({ unlove = false, confirmations = 2 } = {}) {
    this.unlove = unlove;
    this.confirmations = confirmations;
    this.current = null;
  }

  reset() {
    this.current = null;
  }

  /// snap: get_now_playing 的原始返回。liked 不是布尔值时忽略，
  /// 免得把上一首的状态算到这一首头上。
  /// 返回 null 或 { kind: 'love' | 'unlove', track: { title, artist, album, duration } }。
  observe(snap) {
    const t = snap && snap.track;
    const liked = snap && snap.liked;
    if (!t || !t.title || !t.artist || typeof liked !== 'boolean') {
      this.current = null;
      return null;
    }

    const key = keyOf(t);
    let c = this.current;
    if (!c || c.key !== key) {
      this.current = {
        key,
        title: t.title,
        artist: t.artist,
        album: t.album || '',
        duration: t.duration || 0,
        liked,
        streak: 1,
        loved: false,
      };
      return null;
    }

    if (c.liked === liked) c.streak++;
    else {
      c.liked = liked;
      c.streak = 1;
    }

    const track = {
      title: c.title,
      artist: c.artist,
      album: c.album,
      duration: c.duration,
    };

    // 连续几次都为 true 才上报：YesPlayMusic 会先改界面，源站收藏失败后再回滚，
    // 只看一次快照容易误报。没成功前每次轮询都会再给一次事件，方便网络恢复后重试。
    if (liked && !c.loved && c.streak >= this.confirmations) return { kind: 'love', track };

    // 只有确实同步过喜欢才撤销；没上报成功过就不用多调一次接口。
    if (!liked && this.unlove && c.loved) return { kind: 'unlove', track };

    return null;
  }

  /// 调用 Last.fm 成功后再改状态；失败就保持原样，下次轮询会重试。
  markSynced(kind) {
    const c = this.current;
    if (!c) return;
    if (kind === 'love') c.loved = true;
    else if (kind === 'unlove') c.loved = false;
  }
}
