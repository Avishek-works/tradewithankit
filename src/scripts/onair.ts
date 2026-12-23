/**
 * Watch Live: asks /api/live-status what is really on the channel and presents it truthfully.
 * Nothing is labelled "Live" unless the YouTube API confirmed an active broadcast.
 */
import { track } from './analytics';

const root = document.querySelector<HTMLElement>('[data-onair]');
if (root) {
  const q = <T extends HTMLElement>(s: string) => root.querySelector<T>(s)!;
  const playBtn = q<HTMLButtonElement>('[data-play]');
  const thumb = q<HTMLImageElement>('[data-thumb]');
  const fallback = q<HTMLElement>('[data-fallback]');
  const player = q<HTMLElement>('[data-player]');
  const tag = q<HTMLElement>('[data-state-tag]');
  const title = q('[data-video-title]');
  const sub = q('[data-video-sub]');
  const watchLabel = q('[data-watch-label]');

  const show = (id: string, kind: 'live' | 'recorded', label: string) => {
    fallback.hidden = true;
    playBtn.hidden = false;
    playBtn.setAttribute('aria-label', `Play: ${label}`);
    // Prefer the full-resolution poster; fall back when YouTube has no maxres (it serves a 120×90 stub).
    const low = `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;
    thumb.onerror = () => { thumb.onerror = null; thumb.src = low; };
    thumb.onload = () => { if (thumb.naturalWidth <= 120) { thumb.onload = null; thumb.src = low; } };
    thumb.src = `https://i.ytimg.com/vi/${id}/maxresdefault.jpg`;
    thumb.hidden = false;
    playBtn.onclick = () => {
      const f = document.createElement('iframe');
      f.src = `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0`;
      f.title = label;
      f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
      f.allowFullscreen = true;
      player.replaceChildren(f);
      track('youtube_click', { location: 'on_air_embed', kind });
    };
    title.textContent = label;
    tag.hidden = false;
    tag.dataset.kind = kind;
    tag.innerHTML = kind === 'live' ? '<span class="dot" aria-hidden="true"></span>Live now' : 'Latest video';
  };

  fetch('/api/live-status')
    .then((r) => (r.ok ? r.json() : null))
    .then((d) => {
      if (!d?.configured) return;
      if (d.live && d.liveVideo) {
        show(d.liveVideo.id, 'live', d.liveVideo.title);
        sub.textContent = 'Live on YouTube right now.';
        watchLabel.textContent = 'Watch live';
      } else if (d.latest) {
        show(d.latest.id, 'recorded', d.latest.title);
        title.textContent = `Latest: ${d.latest.title}`;
        sub.textContent = d.liveChecked
          ? 'No live session right now. Watch the latest video, or check back during the published schedule.'
          : `Watch the latest video. ${sub.dataset.schedule ?? ''}`.trim();
        watchLabel.textContent = 'Watch on YouTube';
      }
    })
    .catch(() => {});
}
