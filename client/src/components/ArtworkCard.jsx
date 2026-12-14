import React from 'react';
import { Play, MoreHorizontal, Music } from 'lucide-react';

function MoodGlyph({ glyph, accent = 'rgba(255,255,255,0.68)' }) {
  if (glyph === 'star') {
    return (
      <svg className="am-mood-svg" viewBox="0 0 180 180" fill="none">
        <path
          d="M90 14C96 58 122 84 166 90C122 96 96 122 90 166C84 122 58 96 14 90C58 84 84 58 90 14Z"
          stroke={accent}
          strokeWidth="2.4"
          strokeLinejoin="round"
        />
      </svg>
    );
  }
  if (glyph === 'broken-heart') {
    return (
      <svg className="am-mood-svg" viewBox="0 0 180 180" fill="none">
        <path
          d="M90 152C90 152 24 112 24 62C24 41 40 26 60 26C73 26 84 33 90 44C96 33 107 26 120 26C140 26 156 41 156 62C156 112 90 152 90 152Z"
          stroke={accent}
          strokeWidth="2.4"
          strokeDasharray="10 8"
          strokeLinejoin="round"
        />
      </svg>
    );
  }
  if (glyph === 'heart') {
    return (
      <svg className="am-mood-svg" viewBox="0 0 180 180" fill="none">
        <path
          d="M90 152C90 152 24 112 24 62C24 41 40 26 60 26C73 26 84 33 90 44C96 33 107 26 120 26C140 26 156 41 156 62C156 112 90 152 90 152Z"
          stroke={accent}
          strokeWidth="2.4"
          strokeLinejoin="round"
        />
      </svg>
    );
  }
  if (glyph === 'bolt') {
    return (
      <svg className="am-mood-svg" viewBox="0 0 180 180" fill="none">
        <path
          d="M116 14L40 96H94L64 166L142 84H88L116 14Z"
          stroke={accent}
          strokeWidth="2.4"
          strokeLinejoin="round"
        />
      </svg>
    );
  }
  return (
    <svg className="am-mood-svg" viewBox="0 0 180 180" fill="none">
      <circle cx="90" cy="90" r="68" stroke={accent} strokeWidth="2.4" />
      <circle cx="90" cy="90" r="46" stroke={accent} strokeWidth="2.4" />
      <circle cx="90" cy="90" r="24" stroke={accent} strokeWidth="2.4" />
    </svg>
  );
}

function BrandWatermark({ dark = false }) {
  return (
    <span className={`am-card-mark ${dark ? 'dark' : ''}`}>
      <Music size={10} strokeWidth={2.5} />
      <span>music</span>
    </span>
  );
}

export default function ArtworkCard({ item, size = 'square', onSelect, onMenu }) {
  const isTall = size === 'tall';

  const renderTallContent = () => {
    if (item.variant === 'poster') {
      return (
        <div className="am-tall-surface" style={{ background: item.bg }}>
          <img className="am-tall-bg-img" src={item.image} alt={item.title} referrerPolicy="no-referrer" />
          <div className="am-poster-top">
            {item.badgeTop && <span className="am-poster-kicker">{item.badgeTop}</span>}
            {item.badgeTitle && <strong className="am-poster-headline">{item.badgeTitle}</strong>}
          </div>
          <div className="am-tall-caption dark-glass">
            {item.kicker && <span className="am-cap-kicker">{item.kicker}</span>}
            {item.title && <b className="am-cap-title">{item.title}</b>}
            {item.subtitle && <small className="am-cap-sub">{item.subtitle}</small>}
          </div>
        </div>
      );
    }

    if (item.variant === 'essentials-tall') {
      return (
        <div className="am-tall-surface" style={{ background: item.footerBg }}>
          <div className="am-ess-band tall" style={{ background: item.headerBg }}>
            <BrandWatermark dark />
            <span className="am-ess-label">{item.headerText}</span>
          </div>
          <div className="am-ess-photo tall">
            <img src={item.image} alt={item.title} referrerPolicy="no-referrer" />
          </div>
          <div className="am-tall-caption solid" style={{ background: item.footerBg }}>
            {item.kicker && <span className="am-cap-kicker">{item.kicker}</span>}
            {item.title && <b className="am-cap-title">{item.title}</b>}
            {item.subtitle && <small className="am-cap-sub">{item.subtitle}</small>}
          </div>
        </div>
      );
    }

    if (item.variant === 'mood-tall') {
      return (
        <div className="am-tall-surface" style={{ background: item.bg }}>
          <BrandWatermark />
          <div className="am-tall-glyph-wrap">
            <MoodGlyph glyph={item.glyph} accent={item.accent} />
          </div>
          <div className="am-tall-caption subtle">
            {item.kicker && <span className="am-cap-kicker">{item.kicker}</span>}
            {item.title && <b className="am-cap-title">{item.title}</b>}
            {item.subtitle && <small className="am-cap-sub">{item.subtitle}</small>}
          </div>
        </div>
      );
    }

    if (item.variant === 'replay-tall') {
      return (
        <div className="am-tall-surface am-replay" style={{ background: item.bg }}>
          <div className="am-replay-inner">
            <span className="am-replay-badge">{item.topBadge}</span>
            {item.headline && <div className="am-replay-headline">{item.headline}</div>}
            {item.bigWord && (
              <div className={`am-replay-big ${item.mutedBig ? 'muted' : ''}`}>{item.bigWord}</div>
            )}
          </div>
          <div className="am-tall-caption subtle">
            {item.title && <b className="am-cap-title">{item.title}</b>}
            {item.subtitle && <small className="am-cap-sub">{item.subtitle}</small>}
          </div>
        </div>
      );
    }

    return (
      <div className="am-tall-surface" style={{ background: item.bg }}>
        <BrandWatermark />
        <div className="am-gradient-center">{item.centerTitle}</div>
        <div className="am-tall-caption subtle">
          {item.kicker && <span className="am-cap-kicker">{item.kicker}</span>}
          {item.title && <b className="am-cap-title">{item.title}</b>}
          {item.subtitle && <small className="am-cap-sub">{item.subtitle}</small>}
        </div>
      </div>
    );
  };

  const renderSquareArtwork = () => {
    if (item.variant === 'essentials-square') {
      return (
        <div className="am-sq-surface am-ess-sq">
          <div className="am-ess-band sq" style={{ background: item.headerBg }}>
            <BrandWatermark dark />
            <span className="am-ess-label sq">{item.headerText}</span>
          </div>
          <div className="am-ess-photo sq">
            <img src={item.image} alt={item.title} referrerPolicy="no-referrer" />
          </div>
        </div>
      );
    }

    if (item.glyph) {
      return (
        <div className="am-sq-surface" style={{ background: item.bg }}>
          <BrandWatermark />
          <MoodGlyph glyph={item.glyph} />
        </div>
      );
    }

    if (item.variant === 'chevron') {
      return (
        <div className="am-sq-surface" style={{ background: item.bg }}>
          <BrandWatermark />
          <svg className="am-station-svg" viewBox="0 0 200 200" fill="none">
            <path d="M10 20L100 100L10 180V20Z" fill="rgba(255,255,255,0.16)" />
            <path d="M55 20L145 100L55 180V20Z" fill="rgba(255,255,255,0.22)" />
            <path d="M100 20L190 100L100 180V20Z" fill="rgba(255,255,255,0.28)" />
          </svg>
        </div>
      );
    }

    if (item.variant === 'prism') {
      return (
        <div className="am-sq-surface" style={{ background: item.bg }}>
          <BrandWatermark />
          <svg className="am-station-svg" viewBox="0 0 200 200" fill="none">
            <polygon points="100,100 200,20 200,110" fill="rgba(56,189,248,0.35)" />
            <polygon points="100,100 200,110 175,200" fill="rgba(34,211,238,0.28)" />
            <polygon points="100,100 175,200 70,200" fill="rgba(59,130,246,0.38)" />
            <polygon points="100,100 110,0 200,20" fill="rgba(129,140,248,0.3)" />
          </svg>
        </div>
      );
    }

    if (item.variant === 'collage') {
      return (
        <div className="am-sq-surface am-collage" style={{ background: item.bg }}>
          <BrandWatermark />
          {item.avatars?.[0] && <img className="am-av a1" src={item.avatars[0]} alt="" referrerPolicy="no-referrer" />}
          {item.avatars?.[1] && <img className="am-av a2" src={item.avatars[1]} alt="" referrerPolicy="no-referrer" />}
          {item.avatars?.[2] && <img className="am-av a3" src={item.avatars[2]} alt="" referrerPolicy="no-referrer" />}
        </div>
      );
    }

    return (
      <div className="am-sq-surface">
        <img src={item.image || item.cover} alt={item.title} className="am-sq-img" referrerPolicy="no-referrer" />
      </div>
    );
  };

  if (isTall) {
    return (
      <div className="am-card-tall" onClick={() => onSelect(item)}>
        {renderTallContent()}
        <button
          type="button"
          className="am-hover-play"
          onClick={e => {
            e.stopPropagation();
            onSelect(item);
          }}
          aria-label={`Play ${item.title || item.centerTitle}`}
        >
          <Play size={16} fill="currentColor" />
        </button>
      </div>
    );
  }

  return (
    <div className="am-card-square" onClick={() => onSelect(item)}>
      <div className="am-sq-media">
        {renderSquareArtwork()}
        <button
          type="button"
          className="am-hover-play"
          onClick={e => {
            e.stopPropagation();
            onSelect(item);
          }}
          aria-label={`Play ${item.title}`}
        >
          <Play size={16} fill="currentColor" />
        </button>
        {onMenu && (
          <button
            type="button"
            className="am-hover-more"
            onClick={e => {
              e.stopPropagation();
              onMenu(item);
            }}
            aria-label="More options"
          >
            <MoreHorizontal size={16} />
          </button>
        )}
      </div>
      <div className="am-sq-caption">
        <b className="am-truncate">{item.title}</b>
        <small className="am-truncate">{item.subtitle || item.artist}</small>
      </div>
    </div>
  );
}
