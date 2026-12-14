import React, { useState } from 'react';
import {
  Home,
  LayoutGrid,
  TrendingUp,
  Clock,
  Mic2,
  Disc3,
  Music,
  ListMusic,
  Star,
  Plus,
  Search,
  ChevronUp,
  ChevronDown,
  MoreHorizontal,
  LogIn,
  LogOut,
  X
} from 'lucide-react';

export default function Sidebar({
  page,
  setPage,
  query,
  setQuery,
  onSearchSubmit,
  playlists,
  user,
  onOpenAuth,
  onSignOut,
  onOpenCreatePlaylist,
  mobileOpen,
  onCloseMobile
}) {
  const [libraryOpen, setLibraryOpen] = useState(true);
  const [playlistsOpen, setPlaylistsOpen] = useState(true);
  const [menuOpen, setMenuOpen] = useState(false);

  const primaryNav = [
    { id: 'Home', label: 'Home', icon: Home },
    { id: 'New', label: 'New', icon: LayoutGrid },
    { id: 'Trending', label: 'Trending', icon: TrendingUp }
  ];

  const libraryNav = [
    { id: 'Recently Added', label: 'Recently Added', icon: Clock },
    { id: 'Artists', label: 'Artists', icon: Mic2 },
    { id: 'Albums', label: 'Albums', icon: Disc3 },
    { id: 'Songs', label: 'Songs', icon: Music }
  ];

  const handleNav = id => {
    setPage(id);
    onCloseMobile();
  };

  const initials = user?.name
    ? user.name
        .split(' ')
        .map(w => w[0])
        .join('')
        .slice(0, 2)
        .toUpperCase()
    : 'TB';

  return (
    <aside className={`am-sidebar ${mobileOpen ? 'open' : ''}`}>
      <div className="am-sidebar-header">
        <button className="am-brand" onClick={() => handleNav('Home')} type="button">
          <span className="am-brand-badge">
            <Music size={15} strokeWidth={2.5} />
          </span>
          <span className="am-brand-text">TuneBox</span>
        </button>

        <div className="am-brand-actions">
          <div className="am-menu-anchor">
            <button
              className="am-icon-btn"
              onClick={() => setMenuOpen(v => !v)}
              title="Menu"
              type="button"
            >
              <MoreHorizontal size={16} />
            </button>
            {menuOpen && (
              <div className="am-popover" onMouseLeave={() => setMenuOpen(false)}>
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    onOpenCreatePlaylist();
                  }}
                >
                  New Playlist
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    handleNav('Trending');
                  }}
                >
                  Trending & YouTube
                </button>
                {user ? (
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      onSignOut();
                    }}
                  >
                    Sign Out
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      onOpenAuth();
                    }}
                  >
                    Sign In
                  </button>
                )}
              </div>
            )}
          </div>
          <button className="am-icon-btn am-mobile-only" onClick={onCloseMobile} type="button">
            <X size={18} />
          </button>
        </div>
      </div>

      <form
        className="am-sidebar-search"
        onSubmit={e => {
          e.preventDefault();
          onSearchSubmit(query);
          onCloseMobile();
        }}
      >
        <input
          value={query}
          onChange={e => {
            setQuery(e.target.value);
            if (e.target.value.trim() && page === 'Home') {
              setPage('Search');
            }
          }}
          placeholder="Search"
          aria-label="Search music"
        />
        {query ? (
          <button
            type="button"
            className="am-search-clear"
            onClick={() => setQuery('')}
            title="Clear search"
          >
            <X size={13} />
          </button>
        ) : (
          <Search size={14} className="am-search-ico" />
        )}
      </form>

      <div className="am-sidebar-scroll">
        <nav className="am-nav-group">
          {primaryNav.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              className={`am-nav-item ${page === id ? 'active' : ''}`}
              onClick={() => handleNav(id)}
            >
              <Icon size={17} className="am-nav-icon" />
              <span>{label}</span>
            </button>
          ))}
        </nav>

        <div className="am-section-block">
          <div className="am-section-header">
            <button
              type="button"
              className="am-section-title"
              onClick={() => setLibraryOpen(v => !v)}
            >
              <ListMusic size={15} />
              <span>Library</span>
            </button>
            <div className="am-section-tools">
              <button
                type="button"
                className="am-icon-btn sm"
                onClick={() => handleNav('Songs')}
                title="View all songs"
              >
                <MoreHorizontal size={14} />
              </button>
              <button
                type="button"
                className="am-icon-btn sm"
                onClick={() => setLibraryOpen(v => !v)}
                aria-label="Toggle Library"
              >
                {libraryOpen ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
              </button>
            </div>
          </div>

          {libraryOpen && (
            <div className="am-subnav">
              {libraryNav.map(({ id, label, icon: Icon }) => (
                <button
                  key={id}
                  type="button"
                  className={`am-nav-item sub ${page === id ? 'active' : ''}`}
                  onClick={() => handleNav(id)}
                >
                  <Icon size={16} className="am-nav-icon" />
                  <span>{label}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="am-section-block">
          <div className="am-section-header">
            <button
              type="button"
              className="am-section-title"
              onClick={() => setPlaylistsOpen(v => !v)}
            >
              <ListMusic size={15} />
              <span>Playlists</span>
            </button>
            <div className="am-section-tools">
              <button
                type="button"
                className="am-icon-btn sm"
                onClick={onOpenCreatePlaylist}
                title="Create playlist"
              >
                <Plus size={14} />
              </button>
              <button
                type="button"
                className="am-icon-btn sm"
                onClick={() => setPlaylistsOpen(v => !v)}
                aria-label="Toggle Playlists"
              >
                {playlistsOpen ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
              </button>
            </div>
          </div>

          {playlistsOpen && (
            <div className="am-subnav">
              <button
                type="button"
                className={`am-nav-item sub ${page === 'All Playlists' ? 'active' : ''}`}
                onClick={() => handleNav('All Playlists')}
              >
                <LayoutGrid size={16} className="am-nav-icon" />
                <span>All Playlists</span>
              </button>
              <button
                type="button"
                className={`am-nav-item sub ${page === 'Favourite Songs' ? 'active' : ''}`}
                onClick={() => handleNav('Favourite Songs')}
              >
                <Star size={16} className="am-nav-icon" />
                <span>Favourite Songs</span>
              </button>
              {playlists.map((pl, idx) => (
                <button
                  key={`${pl.name}-${idx}`}
                  type="button"
                  className={`am-nav-item sub playlist ${page === `playlist:${idx}` ? 'active' : ''}`}
                  onClick={() => handleNav(`playlist:${idx}`)}
                >
                  <span className="am-pl-thumb">
                    <Music size={11} />
                  </span>
                  <span className="am-truncate">{pl.name}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="am-sidebar-footer">
        <button
          type="button"
          className="am-profile-btn"
          onClick={() => (user ? null : onOpenAuth())}
        >
          <span className="am-avatar">{initials}</span>
          <span className="am-profile-name am-truncate">
            {user?.name || 'Guest Listener'}
          </span>
        </button>
        {user ? (
          <button
            type="button"
            className="am-icon-btn"
            onClick={onSignOut}
            title="Sign out"
          >
            <LogOut size={15} />
          </button>
        ) : (
          <button
            type="button"
            className="am-icon-btn"
            onClick={onOpenAuth}
            title="Sign in"
          >
            <LogIn size={15} />
          </button>
        )}
      </div>
    </aside>
  );
}
