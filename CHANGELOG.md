# Changelog

## 1.1.0 - 2026-11-30

对应 issue：[#1 喜欢的歌能否也同步一下](https://github.com/PieJEed/ypm-plugin-lastfm-scrobbler/issues/1)

- 新增红心同步：点亮当前播放曲目的红心时调用 `track.love`，可选在取消红心时调用 `track.unlove`。
- 红心需要连续两次轮询确认，避免源站收藏失败回滚造成误报；只同步当前播放的曲目。
- 适配 Last.fm 2026-12-01 API 调整：`track.love` 需要 Pro，失败时退避 24 小时并提示一次，不影响 scrobble。
- 插件设置与 README 增加 Pro 说明。

## 1.0.0 - 2026-11-24

- 首个版本：通过 YesPlayMusic 本地 MCP 读取播放状态，同步 now playing 与 scrobble 到 Last.fm。
- 支持 Last.fm 桌面授权（`auth.getToken` → 浏览器授权 → `auth.getSession`），登录状态本地保存。
- 按 Last.fm 规则判断（长于 30 秒，听满一半或 4 分钟），支持严格 / 几乎听完两档。
- 暂停不计时，单曲循环与重新播放按新的一遍计算，中途拖动不重复上报。
- 离线队列（最多 500 条，60 秒重试，超过 14 天丢弃）。
