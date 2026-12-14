import React from 'react';
import {
  Shuffle,
  SkipBack,
  Play,
  Pause,
  SkipForward,
  Repeat,
  Volume2,
  VolumeX,
  ListMusic,
  MessageSquareQuote,
  Music,
  Heart,
  Menu,
  Video
} from 'lucide-react';

export default function TopPlayerBar({
  current,
  playing,
  onTogglePlay,
  onPrev,
  onNext,
  shuffle,
  onToggleShuffle,
  repeat,
  onToggleRepeat,
  progress,
  duration,
  onSeek,
  volume,
  onVolumeChange,
  isFavorite,
  onToggleFavorite,
  showVideo,
  onToggleVideo,
  showQueue,
  onToggleQueue,
  onOpenMobileNav,
  fmt
}) {
  const pct = duration > 0 ? Math.min(100, (progress / duration) * 100) : 0;

  return (
    <header className="am-topbar">
      <div className="am-topbar-left">
        <button
          type="button"
          className="am-icon-btn am-mobile-only"
          onClick={onOpenMobileNav}
          aria-label="Open menu"
        >
          <Menu size={19} />
        </button>

        <div className="am-transport">
          <button
            type="button"
            className={`am-ctrl-btn ${shuffle ? 'active' : ''}`}
            onClick={onToggleShuffle}
            title="Shuffle"
          >
            <Shuffle size={15} />
          </button>
          <button
            type="button"
            className="am-ctrl-btn"
            onClick={onPrev}
            title="Previous"
          >
            <SkipBack size={16} fill="currentColor" />
          </button>
          <button
            type="button"
            className="am-ctrl-btn play"
            onClick={onTogglePlay}
            title={playing ? 'Pause' : 'Play'}
          >
            {playing ? <Pause size={18} fill="currentColor" /> : <Play size={18} fill="currentColor" />}
          </button>
          <button
            type="button"
            className="am-ctrl-btn"
            onClick={onNext}
            title="Next"
          >
            <SkipForward size={16} fill="currentColor" />
          </button>
          <button
            type="button"
            className={`am-ctrl-btn ${repeat ? 'active' : ''}`}
            onClick={onToggleRepeat}
            title="Repeat"
          >
            <Repeat size={15} />
          </button>
        </div>
      </div>

      <div className="am-lcd">
        <div className="am-lcd-art">
          {current?.cover ? (
            <img src={current.cover} alt={current.title} referrerPolicy="no-referrer" />
          ) : (
            <Music size={17} />
          )}
        </div>

        {current ? (
          <div className="am-lcd-body">
            <div className="am-lcd-meta">
              <div className="am-lcd-text">
                <strong className="am-truncate">{current.title}</strong>
                <span className="am-truncate">
                  {current.artist}
                  {current.album ? ` — ${current.album}` : ''}
                </span>
              </div>
              <div className="am-lcd-right">
                <span className="am-lcd-time">
                  {fmt(progress)} / {fmt(duration)}
                </span>
                <button
                  type="button"
                  className={`am-lcd-heart ${isFavorite ? 'liked' : ''}`}
                  onClick={() => onToggleFavorite(current)}
                  title="Favourite"
                >
                  <Heart size={13} fill={isFavorite ? 'currentColor' : 'none'} />
                </button>
              </div>
            </div>
            <div className="am-lcd-scrubber">
              <div className="am-lcd-fill" style={{ width: `${pct}%` }} />
              <input
                type="range"
                min="0"
                max={duration || 100}
                value={progress}
                onChange={e => onSeek(+e.target.value)}
                aria-label="Seek track"
              />
            </div>
          </div>
        ) : (
          <div className="am-lcd-idle">
            <Music size={18} />
          </div>
        )}
      </div>

      <div className="am-topbar-right">
        <div className="am-volume-box">
          <button
            type="button"
            className="am-ctrl-btn"
            onClick={() => onVolumeChange(volume > 0 ? 0 : 0.75)}
            title={volume === 0 ? 'Unmute' : 'Mute'}
          >
            {volume === 0 ? <VolumeX size={16} /> : <Volume2 size={16} />}
          </button>
          <input
            className="am-volume-slider"
            type="range"
            min="0"
            max="1"
            step="0.01"
            value={volume}
            onChange={e => onVolumeChange(+e.target.value)}
            aria-label="Volume"
          />
        </div>

        {current?.youtubeId ? (
          <button
            type="button"
            className={`am-ctrl-btn am-pill-toggle ${showVideo ? 'active' : ''}`}
            onClick={onToggleVideo}
            title={showVideo ? 'Hide video' : 'Show YouTube video'}
          >
            <Video size={16} />
          </button>
        ) : (
          <button
            type="button"
            className="am-ctrl-btn"
            onClick={onToggleQueue}
            title="Lyrics / Up Next"
          >
            <MessageSquareQuote size={16} />
          </button>
        )}

        <button
          type="button"
          className={`am-ctrl-btn ${showQueue ? 'active' : ''}`}
          onClick={onToggleQueue}
          title="Playing Next"
        >
          <ListMusic size={17} />
        </button>
      </div>
    </header>
  );
}
