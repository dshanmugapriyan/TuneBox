import React, { useState } from 'react';
import { Play, Heart, Share2, MoreHorizontal, Music } from 'lucide-react';

export default function TrackList({
  tracks,
  current,
  playing,
  favorites,
  playlists,
  onPlay,
  onToggleFavorite,
  onShare,
  onAddToPlaylist,
  onOpenCreatePlaylist,
  emptyTitle = 'No songs found',
  emptySubtitle = 'Search for Tamil hits on YouTube or paste a YouTube link.',
  emptyActionLabel,
  onEmptyAction
}) {
  const [openMenuId, setOpenMenuId] = useState(null);

  if (!tracks.length) {
    return (
      <div className="am-empty">
        <Music size={34} />
        <h3>{emptyTitle}</h3>
        <p>{emptySubtitle}</p>
        {emptyActionLabel && onEmptyAction && (
          <button type="button" className="am-primary-btn" onClick={onEmptyAction}>
            {emptyActionLabel}
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="am-track-table">
      <div className="am-track-head">
        <span>#</span>
        <span>Title</span>
        <span className="col-album">Album</span>
        <span className="col-genre">Genre</span>
        <span className="col-plays">Plays</span>
        <span />
      </div>

      {tracks.map((song, idx) => {
        const key = song._id || song.youtubeId || idx;
        const isSelected = Boolean(
          (current?._id && song._id && current._id === song._id) ||
            (song.youtubeId && song.youtubeId === current?.youtubeId)
        );
        const isLiked = favorites.includes(song._id);

        return (
          <div
            key={key}
            className={`am-track-row ${isSelected ? 'selected' : ''}`}
            onDoubleClick={() => onPlay(song)}
          >
            <div className="am-track-idx">
              <span className="idx-num">{idx + 1}</span>
              <button
                type="button"
                className="idx-play"
                onClick={() => onPlay(song)}
                aria-label={`Play ${song.title}`}
              >
                <Play size={13} fill="currentColor" />
              </button>
            </div>

            <div className="am-track-main" onClick={() => onPlay(song)}>
              <div className="am-track-thumb">
                <img src={song.cover} alt="" referrerPolicy="no-referrer" />
                {isSelected && playing && (
                  <span className="am-eq-badge">
                    <i />
                    <i />
                    <i />
                  </span>
                )}
              </div>
              <div className="am-track-titles">
                <b className="am-truncate">{song.title}</b>
                <small className="am-truncate">{song.artist}</small>
              </div>
            </div>

            <span className="col-album am-truncate">
              {song.youtubeId ? 'YouTube Music' : song.album || 'Single'}
            </span>
            <span className="col-genre am-truncate">{song.genre || 'Tamil'}</span>
            <span className="col-plays">{(song.plays || 0).toLocaleString()}</span>

            <div className="am-track-actions">
              <button
                type="button"
                className={`am-icon-btn sm ${isLiked ? 'liked' : ''}`}
                onClick={() => onToggleFavorite(song)}
                title="Favourite"
              >
                <Heart size={15} fill={isLiked ? 'currentColor' : 'none'} />
              </button>
              <button
                type="button"
                className="am-icon-btn sm"
                onClick={() => onShare(song)}
                title="Share link"
              >
                <Share2 size={14} />
              </button>
              <div className="am-menu-anchor">
                <button
                  type="button"
                  className="am-icon-btn sm"
                  onClick={() => setOpenMenuId(prev => (prev === key ? null : key))}
                  title="Add to playlist"
                >
                  <MoreHorizontal size={16} />
                </button>
                {openMenuId === key && (
                  <div className="am-popover right" onMouseLeave={() => setOpenMenuId(null)}>
                    {playlists.map((pl, j) => (
                      <button
                        key={j}
                        type="button"
                        onClick={() => {
                          setOpenMenuId(null);
                          onAddToPlaylist(j, song);
                        }}
                      >
                        Add to {pl.name}
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => {
                        setOpenMenuId(null);
                        onOpenCreatePlaylist();
                      }}
                    >
                      + New Playlist
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
