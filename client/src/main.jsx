import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { io } from 'socket.io-client';
import {
  Search,
  Globe,
  X,
  Play,
  Plus,
  Disc3,
  Mic2,
  ListMusic
} from 'lucide-react';
import Sidebar from './components/Sidebar';
import TopPlayerBar from './components/TopPlayerBar';
import ArtworkCard from './components/ArtworkCard';
import ShelfCarousel from './components/ShelfCarousel';
import TrackList from './components/TrackList';
import {
  TOP_PICKS,
  MOOD_STATIONS,
  STATIONS_FOR_YOU,
  TAMIL_MUSIC_CARDS,
  MALAYALAM_MUSIC_CARDS,
  DECADE_2010S_CARDS,
  REGIONAL_INDIAN_CARDS,
  MADE_FOR_YOU_CARDS,
  REPLAY_CARDS,
  TAMIL_PRESETS,
  YOUTUBE_ARTISTS,
  YOUTUBE_ALBUMS
} from './data/catalog';
import './style.css';

const API = import.meta.env.VITE_API_URL || `${window.location.protocol}//${window.location.hostname}:5000/api`;

const fallback = [
  {
    _id: 'demo-1',
    title: 'Midnight City',
    artist: 'M83',
    album: 'Hurry Up, We’re Dreaming',
    genre: 'Electronic',
    cover: 'https://images.unsplash.com/photo-1519608487953-e999c86e7455?w=600',
    audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3',
    source: 'audio',
    plays: 9821
  },
  {
    _id: 'demo-2',
    title: 'Golden Hour',
    artist: 'JVKE',
    album: 'this is what ____ feels like',
    genre: 'Pop',
    cover: 'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=600',
    audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3',
    source: 'audio',
    plays: 8750
  },
  {
    _id: 'demo-3',
    title: 'Weightless',
    artist: 'Marconi Union',
    album: 'Weightless',
    genre: 'Ambient',
    cover: 'https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?w=600',
    audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3',
    source: 'audio',
    plays: 7432
  }
];

let ytApiPromise;
function loadYouTubeAPI() {
  if (window.YT?.Player) return Promise.resolve(window.YT);
  if (ytApiPromise) return ytApiPromise;
  ytApiPromise = new Promise((resolve, reject) => {
    const prev = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      if (typeof prev === 'function') prev();
      resolve(window.YT);
    };
    let tag = document.querySelector('script[src="https://www.youtube.com/iframe_api"]');
    if (!tag) {
      tag = document.createElement('script');
      tag.src = 'https://www.youtube.com/iframe_api';
      tag.onerror = () => {
        ytApiPromise = null;
        reject(new Error('YouTube Player blocked (check ad blocker / Brave Shields)'));
      };
      document.head.appendChild(tag);
    }
  });
  return ytApiPromise;
}

async function api(path, opts = {}) {
  const token = localStorage.getItem('tb-token');
  const r = await fetch(API + path, {
    ...opts,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(opts.headers || {})
    }
  });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw Error(data.message || 'Request failed');
  return data;
}

const LANGUAGES = ['All', 'Tamil', 'Malayalam', 'Hindi', 'Telugu', 'English'];

function detectLanguage(item) {
  const text = [
    item?.language,
    item?.genre,
    item?.title,
    item?.artist,
    item?.album,
    item?.subtitle,
    item?.role,
    item?.query
  ]
    .filter(Boolean)
    .join(' ');
  if (/[\u0B80-\u0BFF]|\btamil\b|kollywood|anirudh|rahman|yuvan|ilaiyaraaja|harris|prakash|rajinikanth|suriya|ajith|vikram|vijay|dhanush|chinmayi|karthik|imman|santhosh|leon james|sai abhyankkar|hiphop tamizha|nayanthara|andrea|komban|petta|jailer|ghajini|dheena|netrikann|thangalaan|sillunu|veeran|madras gig|think indie/i.test(text)) {
    return 'Tamil';
  }
  if (/[\u0D00-\u0D7F]|\bmalayalam\b|mollywood|gopi sundar|fahadh|prithviraj|aavesham|premalu|manjummel|narivetta|khalifa|jakes bejoy|sushin shyam|vijay yesudas|mohanlal/i.test(text)) {
    return 'Malayalam';
  }
  if (/[\u0C00-\u0C7F]|\btelugu\b|tollywood|thaman|chiranjeevi|kaaka/i.test(text)) {
    return 'Telugu';
  }
  if (/[\u0900-\u097F]|\bhindi\b|bollywood|bhojpuri|haryanvi|punjabi|deewangi|shilpi raj|masoom sharma|pramod premi|sardaar/i.test(text)) {
    return 'Hindi';
  }
  if (/\b(english|electronic|ambient|pop|indie|m83|jvke|marconi|duke dumont|mgmt|petit biscuit|avengers|marvel)\b/i.test(text)) {
    return 'English';
  }
  return 'Other';
}

function matchesLanguage(item, lang) {
  if (!lang || lang === 'All') return true;
  return detectLanguage(item) === lang;
}

function LanguageFilterBar({ language, onSelect, compact = false }) {
  return (
    <div className={`am-lang-bar ${compact ? 'compact' : ''}`} role="group" aria-label="Filter by language">
      <span className="am-lang-label">
        <Globe size={compact ? 14 : 15} />
        <span>Language</span>
      </span>
      <div className="am-lang-pills">
        {LANGUAGES.map(lang => (
          <button
            key={lang}
            type="button"
            className={`am-lang-pill ${language === lang ? 'active' : ''}`}
            onClick={() => onSelect(lang)}
          >
            {lang}
          </button>
        ))}
      </div>
    </div>
  );
}

function dedupeTracks(lists) {
  const seen = new Set();
  const out = [];
  for (const list of lists) {
    for (const item of list || []) {
      const k = item?.youtubeId ? `yt:${item.youtubeId}` : item?._id;
      if (!k || seen.has(k)) continue;
      seen.add(k);
      out.push(item);
    }
  }
  return out;
}

function App() {
  const [songs, setSongs] = useState(fallback);
  const [trending, setTrending] = useState(fallback);
  const [ytTrending, setYtTrending] = useState([]);
  const [recentHistory, setRecentHistory] = useState([]);
  const [ytSongs, setYtSongs] = useState([]);
  const [ytQuery, setYtQuery] = useState('Latest Tamil Hit Songs');
  const [ytLoading, setYtLoading] = useState(false);
  const [ytConfigured, setYtConfigured] = useState(true);
  const [ytError, setYtError] = useState('');
  const [language, setLanguage] = useState('All');
  const [showVideo, setShowVideo] = useState(false);
  const [trendingTab, setTrendingTab] = useState('all');
  const [artistFilter, setArtistFilter] = useState('');
  const [albumFilter, setAlbumFilter] = useState('');

  const [query, setQuery] = useState('');
  const [page, setPage] = useState('Home');
  const [activeCollection, setActiveCollection] = useState(null);
  const [current, setCurrent] = useState(null);
  const [playing, setPlaying] = useState(false);
  const [shuffle, setShuffle] = useState(false);
  const [repeat, setRepeat] = useState(false);
  const [progress, setProgress] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(0.75);

  const [user, setUser] = useState(null);
  const [authOpen, setAuthOpen] = useState(false);
  const [authMode, setAuthMode] = useState('login');
  const [authForm, setAuthForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [favorites, setFavorites] = useState([]);
  const [playlists, setPlaylists] = useState([]);
  const [playlistName, setPlaylistName] = useState('');
  const [showCreate, setShowCreate] = useState(false);
  const [mobileNav, setMobileNav] = useState(false);
  const [showQueue, setShowQueue] = useState(false);
  const [toast, setToast] = useState('');

  const audio = useRef(null);
  const ytPlayerRef = useRef(null);
  const ytReadyRef = useRef(false);
  const ytMountRef = useRef(null);
  const playNextRef = useRef(() => {});
  const playingRef = useRef(playing);
  const volumeRef = useRef(volume);
  const repeatRef = useRef(repeat);
  playingRef.current = playing;
  volumeRef.current = volume;
  repeatRef.current = repeat;

  const notify = t => {
    setToast(t);
    setTimeout(() => setToast(''), 2800);
  };

  const fetchYoutubeTrending = async () => {
    try {
      const data = await api('/youtube/trending');
      setYtConfigured(data.configured !== false);
      if (Array.isArray(data.items)) setYtTrending(data.items);
      return data.items || [];
    } catch {
      return [];
    }
  };

  const searchYouTube = async (term = ytQuery) => {
    const clean = (term || '').trim();
    if (!clean) return [];
    setYtLoading(true);
    setYtError('');
    try {
      const data = await api(`/youtube/search?q=${encodeURIComponent(clean)}`);
      setYtConfigured(data.configured !== false);
      const items = data.items || [];
      setYtSongs(items);
      if (data.quotaExceeded && !items.length) {
        setYtError('Daily YouTube search quota reached — showing Trending & saved YouTube songs.');
      }
      return items;
    } catch (e) {
      if (e.message.includes('YOUTUBE_API_KEY')) setYtConfigured(false);
      setYtError(e.message);
      return [];
    } finally {
      setYtLoading(false);
    }
  };

  useEffect(() => {
    api('/songs').then(d => {
      if (Array.isArray(d) && d.length) setSongs(dedupeTracks([d, fallback]));
    }).catch(() => {});
    api('/songs/trending').then(d => {
      if (Array.isArray(d) && d.length) setTrending(d);
    }).catch(() => {});
    api('/youtube/status').then(d => {
      setYtConfigured(Boolean(d.configured));
      if (d.configured) fetchYoutubeTrending();
    }).catch(() => {});

    if (localStorage.getItem('tb-token')) {
      api('/me')
        .then(u => {
          setUser(u);
          setFavorites(u.favorites || []);
          setPlaylists(u.playlists || []);
        })
        .catch(() => localStorage.removeItem('tb-token'));
    }
    const socket = io(API.replace('/api', ''));
    socket.on('trending:update', setTrending);
    return () => socket.disconnect();
  }, []);

  const ensurePersistedSong = async song => {
    if (!song?.youtubeId || (song._id && !String(song._id).startsWith('yt-'))) return song;
    const saved = await api('/songs/youtube', {
      method: 'POST',
      body: JSON.stringify({
        youtubeId: song.youtubeId,
        title: song.title,
        artist: song.artist,
        album: song.album,
        genre: song.genre || 'Tamil',
        language: song.language || detectLanguage(song),
        cover: song.cover
      })
    });
    setSongs(prev => {
      const exists = prev.some(x => x._id === saved._id || x.youtubeId === saved.youtubeId);
      return exists ? prev.map(x => (x.youtubeId === saved.youtubeId ? saved : x)) : [saved, ...prev];
    });
    setYtSongs(prev => prev.map(x => (x.youtubeId === saved.youtubeId ? saved : x)));
    setYtTrending(prev => prev.map(x => (x.youtubeId === saved.youtubeId ? saved : x)));
    return saved;
  };

  const play = async song => {
    if (!song) return;
    setShowVideo(false);
    setProgress(0);
    setDuration(0);
    setCurrent(song);
    setPlaying(true);
    setRecentHistory(prev => {
      const rest = prev.filter(x => x._id !== song._id && (!song.youtubeId || x.youtubeId !== song.youtubeId));
      return [song, ...rest].slice(0, 15);
    });

    try {
      const target = await ensurePersistedSong(song);
      if (target?._id && !String(target._id).startsWith('yt-')) {
        const updated = await api(`/songs/${target._id}/play`, { method: 'POST' });
        setCurrent(prev => (prev?.youtubeId === updated.youtubeId || prev?._id === updated._id ? updated : prev));
        setSongs(prev => prev.map(x => (x._id === updated._id ? updated : x)));
        setYtSongs(prev => prev.map(x => (x.youtubeId && x.youtubeId === updated.youtubeId ? updated : x)));
        setYtTrending(prev => prev.map(x => (x.youtubeId && x.youtubeId === updated.youtubeId ? updated : x)));
      }
    } catch {}
  };

  const openEditorialCollection = async (item, directTrack = null) => {
    const searchTerm = item.query || item.title || 'Latest Tamil Hit Songs';
    setActiveCollection(item);
    setYtQuery(searchTerm);
    setPage('Collection');

    if (directTrack?.youtubeId || directTrack?.audioUrl) {
      play(directTrack);
    }

    if (ytConfigured) {
      const items = await searchYouTube(searchTerm);
      if (!directTrack && items.length) play(items[0]);
    }
  };

  useEffect(() => {
    if (!audio.current) return;
    audio.current.volume = volume;
    if (current?.youtubeId) {
      audio.current.pause();
      audio.current.removeAttribute('src');
      return;
    }
    if (current?.audioUrl) {
      audio.current.src = current.audioUrl;
      if (playing) audio.current.play().catch(() => setPlaying(false));
    }
  }, [current]);

  useEffect(() => {
    if (!audio.current || current?.youtubeId) return;
    audio.current.volume = volume;
    if (playing) audio.current.play().catch(() => setPlaying(false));
    else audio.current.pause();
  }, [playing, volume, current]);

  useEffect(() => {
    let cancelled = false;
    if (!current?.youtubeId) {
      ytReadyRef.current = false;
      if (ytPlayerRef.current) {
        try { ytPlayerRef.current.destroy?.(); } catch {}
        ytPlayerRef.current = null;
      }
      if (ytMountRef.current) ytMountRef.current.innerHTML = '';
      return;
    }

    loadYouTubeAPI()
      .then(YT => {
        if (cancelled || !ytMountRef.current) return;
        if (ytPlayerRef.current && ytReadyRef.current && ytPlayerRef.current.loadVideoById) {
          ytPlayerRef.current.loadVideoById(current.youtubeId);
          return;
        }
        ytReadyRef.current = false;
        if (ytPlayerRef.current) {
          try { ytPlayerRef.current.destroy?.(); } catch {}
          ytPlayerRef.current = null;
        }
        const playerHost = document.createElement('div');
        ytMountRef.current.innerHTML = '';
        ytMountRef.current.appendChild(playerHost);

        ytPlayerRef.current = new YT.Player(playerHost, {
          videoId: current.youtubeId,
          width: '100%',
          height: '100%',
          playerVars: {
            autoplay: 1,
            controls: 1,
            rel: 0,
            modestbranding: 1,
            playsinline: 1
          },
          events: {
            onReady: e => {
              ytReadyRef.current = true;
              e.target.setVolume(Math.round(volumeRef.current * 100));
              if (playingRef.current) e.target.playVideo();
            },
            onStateChange: e => {
              if (e.data === YT.PlayerState.PLAYING) {
                setPlaying(true);
                const d = e.target.getDuration?.();
                if (Number.isFinite(d) && d > 0) setDuration(d);
              } else if (e.data === YT.PlayerState.PAUSED) {
                setPlaying(false);
              } else if (e.data === YT.PlayerState.ENDED) {
                if (repeatRef.current) {
                  e.target.seekTo?.(0, true);
                  e.target.playVideo?.();
                } else {
                  playNextRef.current();
                }
              }
            },
            onError: e => {
              setPlaying(false);
              const isIp = /^(\d+\.){3}\d+$/.test(window.location.hostname);
              const msg = isIp
                ? `YouTube blocks embeds on IP addresses (${window.location.hostname}) — switch to localhost`
                : e.data === 101 || e.data === 150 || e.data === 153
                  ? 'Uploader disabled embedding for this video — try another track'
                  : `YouTube playback error (${e.data}) — try another track`;
              notify(msg);
            }
          }
        });
      })
      .catch(err => {
        if (!cancelled) {
          setPlaying(false);
          notify(err.message);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [current?.youtubeId]);

  useEffect(() => {
    if (!current?.youtubeId || !ytPlayerRef.current || !ytReadyRef.current) return;
    try {
      ytPlayerRef.current.setVolume?.(Math.round(volume * 100));
      if (playing) ytPlayerRef.current.playVideo?.();
      else ytPlayerRef.current.pauseVideo?.();
    } catch {}
  }, [playing, volume, current?.youtubeId]);

  useEffect(() => {
    if (!current?.youtubeId || !playing) return;
    const timer = setInterval(() => {
      const p = ytPlayerRef.current;
      if (!p?.getCurrentTime) return;
      const t = p.getCurrentTime();
      const d = p.getDuration?.();
      if (Number.isFinite(t)) setProgress(t);
      if (Number.isFinite(d) && d > 0) setDuration(d);
    }, 500);
    return () => clearInterval(timer);
  }, [current?.youtubeId, playing]);

  const filtered = useMemo(
    () =>
      songs.filter(s =>
        [s.title, s.artist, s.album, s.genre].join(' ').toLowerCase().includes(query.toLowerCase())
      ),
    [songs, query]
  );

  const toggleFavorite = async song => {
    if (!user) {
      setAuthOpen(true);
      return;
    }
    try {
      const target = await ensurePersistedSong(song);
      const d = await api(`/me/favorites/${target._id}`, { method: 'POST' });
      setFavorites(d.favorites);
    } catch (e) {
      notify(e.message);
    }
  };

  const authenticate = async e => {
    e.preventDefault();
    setError('');
    const name = authForm.name.trim();
    const email = authForm.email.trim().toLowerCase();
    const password = authForm.password;
    if (authMode === 'register' && name.length < 2) {
      setError('Name must be at least 2 characters');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError('Please enter a valid email address');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters');
      return;
    }
    try {
      const payload = authMode === 'register' ? { name, email, password } : { email, password };
      const d = await api(`/auth/${authMode}`, { method: 'POST', body: JSON.stringify(payload) });
      localStorage.setItem('tb-token', d.token);
      setUser(d.user);
      setFavorites(d.user.favorites || []);
      setPlaylists(d.user.playlists || []);
      setAuthForm({ name: '', email: '', password: '' });
      setAuthOpen(false);
      notify(`Welcome${d.user.name ? ', ' + d.user.name : ''}!`);
    } catch (e) {
      setError(e.message);
    }
  };

  const createPlaylist = async () => {
    if (!user) {
      setAuthOpen(true);
      return;
    }
    if (!playlistName.trim()) {
      notify('Playlist name is required');
      return;
    }
    try {
      const d = await api('/me/playlists', { method: 'POST', body: JSON.stringify({ name: playlistName.trim() }) });
      setPlaylists(d.playlists);
      setPlaylistName('');
      setShowCreate(false);
      notify('Playlist created');
    } catch (e) {
      notify(e.message);
    }
  };

  const addToPlaylist = async (index, song) => {
    if (!user) {
      setAuthOpen(true);
      return;
    }
    try {
      const target = await ensurePersistedSong(song);
      const d = await api(`/me/playlists/${index}/songs/${target._id}`, { method: 'POST' });
      setPlaylists(d.playlists);
      notify('Added to playlist');
    } catch (e) {
      notify(e.message);
    }
  };

  const share = song => {
    const url = song.youtubeId
      ? `https://www.youtube.com/watch?v=${song.youtubeId}`
      : `${location.origin}/?song=${encodeURIComponent(song._id)}`;
    navigator.clipboard?.writeText(url);
    notify('Song link copied');
  };

  const activePlaylist = page.startsWith('playlist:') ? playlists[Number(page.split(':')[1])] : null;
  const playlistTracks = activePlaylist
    ? songs.filter(s => (activePlaylist.songs || []).includes(s._id))
    : [];

  const allTrendingSongs = useMemo(
    () => dedupeTracks([ytTrending, ytSongs, trending, YOUTUBE_ALBUMS]).filter(s => matchesLanguage(s, language)),
    [ytTrending, ytSongs, trending, language]
  );

  const list = useMemo(() => {
    let base;
    if (page === 'Trending') {
      if (trendingTab === 'youtube') base = ytTrending.length ? ytTrending : allTrendingSongs;
      else if (trendingTab === 'search') base = ytSongs.length ? ytSongs : filtered;
      else if (trendingTab === 'library') base = trending;
      else return allTrendingSongs;
    } else if (page === 'Collection') {
      base = ytSongs.length ? ytSongs : dedupeTracks([ytTrending, filtered, YOUTUBE_ALBUMS]);
    } else if (page === 'New') {
      base = dedupeTracks([trending, ytTrending]);
    } else if (page === 'Favourite Songs') {
      base = songs.filter(s => favorites.includes(s._id));
    } else if (page.startsWith('playlist:')) {
      base = playlistTracks;
    } else if (page === 'Search') {
      base = dedupeTracks([filtered, ytSongs, ytTrending]);
    } else if (page === 'Recently Added') {
      base = [...songs].reverse();
    } else {
      base = dedupeTracks([songs, ytTrending]);
    }
    return base.filter(s => matchesLanguage(s, language));
  }, [page, trendingTab, ytTrending, ytSongs, allTrendingSongs, filtered, trending, songs, favorites, playlistTracks, language]);

  const recentlyPlayedShelf = useMemo(
    () =>
      dedupeTracks([recentHistory, ytTrending, songs, ytSongs])
        .slice(0, 10)
        .map(s => ({
          ...s,
          id: s._id || s.youtubeId,
          image: s.cover,
          subtitle: s.artist
        })),
    [recentHistory, ytTrending, songs, ytSongs]
  );

  const allArtists = useMemo(() => {
    const map = new Map();
    for (const a of YOUTUBE_ARTISTS) {
      map.set(a.name.toLowerCase(), {
        name: a.name,
        role: a.role,
        cover: a.cover,
        query: a.query,
        song: null
      });
    }
    for (const s of [...ytTrending, ...ytSongs, ...songs]) {
      const rawName = (s.artist || '').split(',')[0].replace(/\s*-\s*Topic$/i, '').trim();
      if (!rawName || rawName === 'YouTube') continue;
      const key = rawName.toLowerCase();
      if (!map.has(key)) {
        map.set(key, {
          name: rawName,
          role: s.youtubeId ? 'YouTube Artist' : 'Library Artist',
          cover: s.cover,
          query: `${rawName} songs`,
          song: s
        });
      }
    }
    const items = [...map.values()].filter(a => matchesLanguage(a, language));
    if (!artistFilter.trim()) return items;
    const q = artistFilter.toLowerCase();
    return items.filter(a => a.name.toLowerCase().includes(q) || (a.role || '').toLowerCase().includes(q));
  }, [ytTrending, ytSongs, songs, artistFilter, language]);

  const allAlbums = useMemo(() => {
    const map = new Map();
    for (const alb of YOUTUBE_ALBUMS) {
      map.set(alb.id, {
        ...alb,
        _id: alb._id || `yt-${alb.youtubeId}`,
        image: alb.cover
      });
    }
    for (const s of [...songs, ...ytTrending, ...ytSongs]) {
      const albumTitle = s.album && s.album !== 'YouTube Music' && s.album !== 'YouTube Trending' ? s.album : s.title;
      const key = s.youtubeId ? `yt-${s.youtubeId}` : `alb-${albumTitle.toLowerCase()}`;
      if (!map.has(key)) {
        map.set(key, {
          id: key,
          _id: s._id,
          youtubeId: s.youtubeId,
          audioUrl: s.audioUrl,
          title: albumTitle,
          subtitle: s.artist,
          artist: s.artist,
          album: s.album || albumTitle,
          genre: s.genre || 'Tamil',
          image: s.cover,
          cover: s.cover,
          query: `${albumTitle} ${s.artist} songs`
        });
      }
    }
    const items = [...map.values()].filter(a => matchesLanguage(a, language));
    if (!albumFilter.trim()) return items;
    const q = albumFilter.toLowerCase();
    return items.filter(
      a =>
        (a.title || '').toLowerCase().includes(q) ||
        (a.subtitle || '').toLowerCase().includes(q) ||
        (a.genre || '').toLowerCase().includes(q)
    );
  }, [songs, ytTrending, ytSongs, albumFilter, language]);

  const handleLanguageSelect = lang => {
    setLanguage(lang);
    if (lang !== 'All' && ytConfigured) {
      const existingMatches = dedupeTracks([ytTrending, ytSongs, YOUTUBE_ALBUMS]).filter(s =>
        matchesLanguage(s, lang)
      );
      if (existingMatches.length < 5) {
        const term = `Latest ${lang} Hit Songs`;
        setYtQuery(term);
        searchYouTube(term);
      }
    }
  };

  const playNext = () => {
    const pool = list.length ? list : songs;
    if (!pool.length) return;
    if (shuffle && pool.length > 1) {
      const randomIdx = Math.floor(Math.random() * pool.length);
      play(pool[randomIdx]);
      return;
    }
    const i = pool.findIndex(
      s =>
        (current?._id && s._id && s._id === current._id) ||
        (s.youtubeId && s.youtubeId === current?.youtubeId)
    );
    play(pool[(i + 1) % pool.length]);
  };

  const playPrev = () => {
    const pool = list.length ? list : songs;
    if (!pool.length) return;
    const i = pool.findIndex(
      s =>
        (current?._id && s._id && s._id === current._id) ||
        (s.youtubeId && s.youtubeId === current?.youtubeId)
    );
    play(pool[(i - 1 + pool.length) % pool.length]);
  };
  playNextRef.current = playNext;

  const fmt = n => {
    if (!Number.isFinite(n)) return '0:00';
    return `${Math.floor(n / 60)}:${String(Math.floor(n % 60)).padStart(2, '0')}`;
  };

  const isIpHost = /^(\d+\.){3}\d+$/.test(window.location.hostname);
  const localhostUrl = `${window.location.protocol}//localhost${window.location.port ? `:${window.location.port}` : ''}${window.location.pathname}${window.location.search}`;

  const stationsPersonalized = STATIONS_FOR_YOU.map((st, idx) =>
    idx === 0 && user?.name
      ? { ...st, title: `${user.name}'s Station` }
      : st
  );

  const pageTitle = page.startsWith('playlist:')
    ? activePlaylist?.name || 'Playlist'
    : page === 'Collection'
      ? activeCollection?.title || activeCollection?.centerTitle || ytQuery
      : page === 'Trending'
        ? 'Trending'
        : page;

  return (
    <div className="am-app">
      <Sidebar
        page={page}
        setPage={p => {
          setPage(p);
          if (p !== 'Collection') setActiveCollection(null);
        }}
        query={query}
        setQuery={setQuery}
        onSearchSubmit={term => {
          const clean = term.trim();
          if (!clean) return;
          setYtQuery(clean);
          searchYouTube(clean);
          setPage('Search');
        }}
        playlists={playlists}
        user={user}
        onOpenAuth={() => setAuthOpen(true)}
        onSignOut={() => {
          localStorage.removeItem('tb-token');
          setUser(null);
          setFavorites([]);
          setPlaylists([]);
          notify('Signed out');
        }}
        onOpenCreatePlaylist={() => setShowCreate(true)}
        mobileOpen={mobileNav}
        onCloseMobile={() => setMobileNav(false)}
      />

      <div className="am-main-col">
        <TopPlayerBar
          current={current}
          playing={playing}
          onTogglePlay={() => (current ? setPlaying(p => !p) : (list[0] && play(list[0])))}
          onPrev={playPrev}
          onNext={playNext}
          shuffle={shuffle}
          onToggleShuffle={() => setShuffle(s => !s)}
          repeat={repeat}
          onToggleRepeat={() => setRepeat(r => !r)}
          progress={progress}
          duration={duration}
          onSeek={nextTime => {
            setProgress(nextTime);
            if (current?.youtubeId) ytPlayerRef.current?.seekTo?.(nextTime, true);
            else if (audio.current) audio.current.currentTime = nextTime;
          }}
          volume={volume}
          onVolumeChange={setVolume}
          isFavorite={Boolean(current && favorites.includes(current._id))}
          onToggleFavorite={toggleFavorite}
          showVideo={showVideo}
          onToggleVideo={() => setShowVideo(v => !v)}
          showQueue={showQueue}
          onToggleQueue={() => setShowQueue(q => !q)}
          onOpenMobileNav={() => setMobileNav(true)}
          fmt={fmt}
        />

        <main className="am-content">
          {isIpHost && (
            <div className="am-banner">
              <span>
                YouTube blocks video embeds on IP addresses ({window.location.hostname}). Switch to{' '}
                <code>localhost</code> for full Tamil playback.
              </span>
              <a className="am-primary-btn sm" href={localhostUrl}>
                Switch to localhost
              </a>
            </div>
          )}

          <div className="am-page-head">
            <h1>{pageTitle}</h1>
            {page === 'Trending' && (
              <p className="am-page-sub">
                All trending music on YouTube &amp; live TuneBox charts ({allTrendingSongs.length} songs)
              </p>
            )}
            {(page === 'Collection' || page === 'Search') && ytQuery && (
              <p className="am-page-sub">
                {activeCollection?.subtitle || `Streaming tracks & YouTube results for “${ytQuery}”`}
              </p>
            )}
            {page === 'Artists' && (
              <p className="am-page-sub">
                All artists on YouTube ({allArtists.length} artists) — click any artist to stream their songs
              </p>
            )}
            {page === 'Albums' && (
              <p className="am-page-sub">
                All albums &amp; soundtracks on YouTube ({allAlbums.length} albums) — click any album to play
              </p>
            )}
          </div>

          {page === 'Home' && (
            <>
              <ShelfCarousel title="Top Picks for You">
                {TOP_PICKS.map(item => (
                  <ArtworkCard
                    key={item.id}
                    item={item}
                    size="tall"
                    onSelect={openEditorialCollection}
                  />
                ))}
              </ShelfCarousel>

              <ShelfCarousel title="Recently Played" onTitleClick={() => setPage('Songs')}>
                {recentlyPlayedShelf.map(track => (
                  <ArtworkCard
                    key={track.id}
                    item={track}
                    size="square"
                    onSelect={() => play(track)}
                    onMenu={() => toggleFavorite(track)}
                  />
                ))}
              </ShelfCarousel>

              <ShelfCarousel title="Find Your Mood">
                {MOOD_STATIONS.map(item => (
                  <ArtworkCard
                    key={item.id}
                    item={item}
                    size="square"
                    onSelect={openEditorialCollection}
                  />
                ))}
              </ShelfCarousel>

              <ShelfCarousel title="Stations for You">
                {stationsPersonalized.map(item => (
                  <ArtworkCard
                    key={item.id}
                    item={item}
                    size="square"
                    onSelect={openEditorialCollection}
                  />
                ))}
              </ShelfCarousel>

              <ShelfCarousel title="Tamil Music" onTitleClick={() => setPage('Trending')}>
                {TAMIL_MUSIC_CARDS.map(item => (
                  <ArtworkCard
                    key={item.id}
                    item={item}
                    size="square"
                    onSelect={openEditorialCollection}
                  />
                ))}
              </ShelfCarousel>

              <ShelfCarousel title="Malayalam Music" onTitleClick={() => setPage('Trending')}>
                {MALAYALAM_MUSIC_CARDS.map(item => (
                  <ArtworkCard
                    key={item.id}
                    item={item}
                    size="square"
                    onSelect={openEditorialCollection}
                  />
                ))}
              </ShelfCarousel>

              <ShelfCarousel title="Playlists Made for You">
                {MADE_FOR_YOU_CARDS.map(item => (
                  <ArtworkCard
                    key={item.id}
                    item={item}
                    size="tall"
                    onSelect={openEditorialCollection}
                  />
                ))}
              </ShelfCarousel>

              <ShelfCarousel title="2010s">
                {DECADE_2010S_CARDS.map(item => (
                  <ArtworkCard
                    key={item.id}
                    item={item}
                    size="square"
                    onSelect={openEditorialCollection}
                  />
                ))}
              </ShelfCarousel>

              <ShelfCarousel title="Regional Indian">
                {REGIONAL_INDIAN_CARDS.map(item => (
                  <ArtworkCard
                    key={item.id}
                    item={item}
                    size="square"
                    onSelect={openEditorialCollection}
                  />
                ))}
              </ShelfCarousel>

              <ShelfCarousel title="Replay: Your Top Music">
                {REPLAY_CARDS.map(item => (
                  <ArtworkCard
                    key={item.id}
                    item={item}
                    size="tall"
                    onSelect={openEditorialCollection}
                  />
                ))}
              </ShelfCarousel>
            </>
          )}

          {page === 'New' && (
            <>
              <ShelfCarousel title="Trending & Made for You">
                {MADE_FOR_YOU_CARDS.map(item => (
                  <ArtworkCard
                    key={item.id}
                    item={item}
                    size="tall"
                    onSelect={openEditorialCollection}
                  />
                ))}
              </ShelfCarousel>

              <section className="am-section-block-main">
                <div className="am-section-title-row">
                  <h2>New &amp; Live Trending Charts</h2>
                  <span className="am-live-pill">
                    <i /> Real-time
                  </span>
                </div>
                <TrackList
                  tracks={list}
                  current={current}
                  playing={playing}
                  favorites={favorites}
                  playlists={playlists}
                  onPlay={play}
                  onToggleFavorite={toggleFavorite}
                  onShare={share}
                  onAddToPlaylist={addToPlaylist}
                  onOpenCreatePlaylist={() => setShowCreate(true)}
                />
              </section>
            </>
          )}

          {(page === 'Trending' || page === 'Collection' || page === 'Search') && (
            <>
              <section className="am-yt-tools">
                {!ytConfigured && (
                  <div className="am-banner warn">
                    <span>
                      <strong>YouTube API key not set:</strong> Add <code>YOUTUBE_API_KEY</code> in{' '}
                      <code>server/.env</code> for search, or paste any YouTube URL below to play right now.
                    </span>
                  </div>
                )}

                <div className="am-tool-grid">
                  <form
                    className="am-tool-input"
                    onSubmit={e => {
                      e.preventDefault();
                      searchYouTube(ytQuery).then(items => {
                        if (page === 'Trending' && items.length) setTrendingTab('search');
                      });
                    }}
                  >
                    <Search size={15} />
                    <input
                      value={ytQuery}
                      onChange={e => setYtQuery(e.target.value)}
                      placeholder="Search YouTube trending songs, singers, movies..."
                    />
                    <button type="submit" className="am-primary-btn sm" disabled={ytLoading}>
                      {ytLoading ? 'Searching...' : 'Search'}
                    </button>
                  </form>

                  <LanguageFilterBar language={language} onSelect={handleLanguageSelect} />
                </div>

                <div className="am-chip-row">
                  {TAMIL_PRESETS.map(preset => (
                    <button
                      key={preset}
                      type="button"
                      className={`am-chip ${ytQuery === preset ? 'active' : ''}`}
                      onClick={() => {
                        setYtQuery(preset);
                        searchYouTube(preset).then(() => {
                          if (page === 'Trending') setTrendingTab('search');
                        });
                      }}
                    >
                      {preset}
                    </button>
                  ))}
                </div>
                {ytError && ytConfigured && <p className="am-err">{ytError}</p>}
              </section>

              <section className="am-section-block-main">
                <div className="am-section-title-row">
                  <h2>
                    {page === 'Trending'
                      ? 'All Trending Songs'
                      : page === 'Search'
                        ? 'Search Results'
                        : 'Tracks'}
                  </h2>

                  {page === 'Trending' && (
                    <div className="am-tab-group">
                      {[
                        ['all', `All (${allTrendingSongs.length})`],
                        ['youtube', `YouTube Chart (${ytTrending.length})`],
                        ['search', `Search (${ytSongs.length})`],
                        ['library', `Top Plays (${trending.length})`]
                      ].map(([id, label]) => (
                        <button
                          key={id}
                          type="button"
                          className={`am-tab-btn ${trendingTab === id ? 'active' : ''}`}
                          onClick={() => setTrendingTab(id)}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <TrackList
                  tracks={list}
                  current={current}
                  playing={playing}
                  favorites={favorites}
                  playlists={playlists}
                  onPlay={play}
                  onToggleFavorite={toggleFavorite}
                  onShare={share}
                  onAddToPlaylist={addToPlaylist}
                  onOpenCreatePlaylist={() => setShowCreate(true)}
                  emptyActionLabel="Load YouTube Trending"
                  onEmptyAction={() => {
                    fetchYoutubeTrending();
                    setTrendingTab('all');
                  }}
                />
              </section>
            </>
          )}

          {page === 'Artists' && (
            <>
              <div className="am-filter-row">
                <form
                  className="am-filter-bar"
                  onSubmit={e => {
                    e.preventDefault();
                    if (artistFilter.trim()) {
                      openEditorialCollection({
                        title: artistFilter.trim(),
                        subtitle: 'YouTube Artist Search',
                        query: `${artistFilter.trim()} songs`
                      });
                    }
                  }}
                >
                  <Search size={15} />
                  <input
                    value={artistFilter}
                    onChange={e => setArtistFilter(e.target.value)}
                    placeholder="Filter listed artists or press Enter to search YouTube..."
                  />
                  {artistFilter && (
                    <button
                      type="button"
                      className="am-icon-btn sm"
                      onClick={() => setArtistFilter('')}
                      aria-label="Clear filter"
                    >
                      <X size={14} />
                    </button>
                  )}
                </form>

                <LanguageFilterBar language={language} onSelect={handleLanguageSelect} compact />
              </div>

              <div className="am-grid-cards">
                {allArtists.map(artist => (
                  <button
                    type="button"
                    key={artist.name}
                    className="am-artist-tile"
                    onClick={() =>
                      openEditorialCollection(
                        {
                          title: artist.name,
                          subtitle: artist.role,
                          query: artist.query
                        },
                        artist.song
                      )
                    }
                  >
                    <div className="am-artist-circle">
                      <img src={artist.cover} alt={artist.name} referrerPolicy="no-referrer" />
                      <span className="am-hover-play">
                        <Play size={16} fill="currentColor" />
                      </span>
                    </div>
                    <b className="am-truncate">{artist.name}</b>
                    <small className="am-truncate">{artist.role}</small>
                  </button>
                ))}
                {!allArtists.length && (
                  <div className="am-empty">
                    <Mic2 size={32} />
                    <h3>No matching artists</h3>
                    <p>Press Enter in the search bar above to search YouTube for “{artistFilter}”.</p>
                  </div>
                )}
              </div>
            </>
          )}

          {page === 'Albums' && (
            <>
              <div className="am-filter-row">
                <form
                  className="am-filter-bar"
                  onSubmit={e => {
                    e.preventDefault();
                    if (albumFilter.trim()) {
                      openEditorialCollection({
                        title: albumFilter.trim(),
                        subtitle: 'YouTube Album Search',
                        query: `${albumFilter.trim()} full album songs`
                      });
                    }
                  }}
                >
                  <Search size={15} />
                  <input
                    value={albumFilter}
                    onChange={e => setAlbumFilter(e.target.value)}
                    placeholder="Filter YouTube albums & OSTs or press Enter to search YouTube..."
                  />
                  {albumFilter && (
                    <button
                      type="button"
                      className="am-icon-btn sm"
                      onClick={() => setAlbumFilter('')}
                      aria-label="Clear filter"
                    >
                      <X size={14} />
                    </button>
                  )}
                </form>

                <LanguageFilterBar language={language} onSelect={handleLanguageSelect} compact />
              </div>

              <div className="am-grid-cards">
                {allAlbums.map(album => (
                  <ArtworkCard
                    key={album.id}
                    item={album}
                    size="square"
                    onSelect={() => openEditorialCollection(album, album)}
                    onMenu={() => toggleFavorite(album)}
                  />
                ))}
                {!allAlbums.length && (
                  <div className="am-empty">
                    <Disc3 size={32} />
                    <h3>No matching albums</h3>
                    <p>Press Enter in the search bar above to search YouTube for “{albumFilter}”.</p>
                  </div>
                )}
              </div>
            </>
          )}

          {page === 'All Playlists' && (
            <div className="am-grid-cards">
              <button
                type="button"
                className="am-new-pl-card"
                onClick={() => setShowCreate(true)}
              >
                <Plus size={28} />
                <span>New Playlist</span>
              </button>
              {playlists.map((pl, idx) => (
                <div
                  key={`${pl.name}-${idx}`}
                  className="am-card-square"
                  onClick={() => setPage(`playlist:${idx}`)}
                >
                  <div className="am-sq-media">
                    <div className="am-sq-surface am-pl-cover">
                      <ListMusic size={42} />
                    </div>
                  </div>
                  <div className="am-sq-caption">
                    <b className="am-truncate">{pl.name}</b>
                    <small>{(pl.songs || []).length} songs</small>
                  </div>
                </div>
              ))}
            </div>
          )}

          {(page === 'Songs' ||
            page === 'Recently Added' ||
            page === 'Favourite Songs' ||
            page.startsWith('playlist:')) && (
            <TrackList
              tracks={list}
              current={current}
              playing={playing}
              favorites={favorites}
              playlists={playlists}
              onPlay={play}
              onToggleFavorite={toggleFavorite}
              onShare={share}
              onAddToPlaylist={addToPlaylist}
              onOpenCreatePlaylist={() => setShowCreate(true)}
              emptyTitle={
                page === 'Favourite Songs'
                  ? 'No favourite songs yet'
                  : 'No tracks in this view yet'
              }
              emptySubtitle="Heart any song or add tracks from Trending / YouTube search."
              emptyActionLabel="Browse Trending Songs"
              onEmptyAction={() => setPage('Trending')}
            />
          )}
        </main>
      </div>

      {showQueue && (
        <aside className="am-queue-drawer">
          <div className="am-queue-head">
            <b>Playing Next</b>
            <button type="button" className="am-icon-btn sm" onClick={() => setShowQueue(false)}>
              <X size={16} />
            </button>
          </div>
          {current && (
            <div className="am-queue-now">
              <span className="am-queue-label">Now Playing</span>
              <div className="am-queue-item active">
                <img src={current.cover} alt="" referrerPolicy="no-referrer" />
                <div>
                  <b className="am-truncate">{current.title}</b>
                  <small className="am-truncate">{current.artist}</small>
                </div>
              </div>
            </div>
          )}
          <div className="am-queue-list">
            <span className="am-queue-label">Up Next</span>
            {(list.length ? list : songs).slice(0, 20).map((s, i) => (
              <button
                type="button"
                key={s._id || s.youtubeId || i}
                className="am-queue-item"
                onClick={() => play(s)}
              >
                <img src={s.cover} alt="" referrerPolicy="no-referrer" />
                <div>
                  <b className="am-truncate">{s.title}</b>
                  <small className="am-truncate">{s.artist}</small>
                </div>
              </button>
            ))}
          </div>
        </aside>
      )}

      {current?.youtubeId && (
        <div className={`yt-dock ${showVideo ? 'visible' : 'audio-only'}`}>
          <div className="yt-dock-bar">
            <span>{current.title}</span>
            <button
              type="button"
              className="am-icon-btn sm"
              onClick={() => setShowVideo(false)}
              title="Audio only"
            >
              <X size={14} />
            </button>
          </div>
          <div className="yt-frame-wrap" ref={ytMountRef} />
        </div>
      )}

      <audio
        ref={audio}
        onTimeUpdate={e => setProgress(e.target.currentTime)}
        onLoadedMetadata={e => setDuration(e.target.duration)}
        onEnded={() => {
          if (repeatRef.current && audio.current) {
            audio.current.currentTime = 0;
            audio.current.play().catch(() => {});
          } else {
            playNext();
          }
        }}
      />

      {toast && <div className="am-toast">{toast}</div>}

      {authOpen && (
        <div className="am-modal-backdrop" onClick={() => setAuthOpen(false)}>
          <form className="am-modal" onSubmit={authenticate} onClick={e => e.stopPropagation()}>
            <button type="button" className="am-modal-close" onClick={() => setAuthOpen(false)}>
              <X size={18} />
            </button>
            <div className="am-modal-brand">
              <span className="am-brand-badge">
                <Play size={12} fill="currentColor" />
              </span>
              <span>TuneBox</span>
            </div>
            <h2>{authMode === 'login' ? 'Sign In' : 'Create Account'}</h2>
            <p>
              {authMode === 'login'
                ? 'Sign in to sync your playlists and favourites.'
                : 'Join TuneBox to save playlists and favourite tracks.'}
            </p>
            {authMode === 'register' && (
              <input
                placeholder="Your name"
                value={authForm.name}
                onChange={e => setAuthForm({ ...authForm, name: e.target.value })}
                required
              />
            )}
            <input
              type="email"
              placeholder="Email address"
              value={authForm.email}
              onChange={e => setAuthForm({ ...authForm, email: e.target.value })}
              required
            />
            <input
              type="password"
              placeholder="Password (6+ characters)"
              minLength="6"
              value={authForm.password}
              onChange={e => setAuthForm({ ...authForm, password: e.target.value })}
              required
            />
            {error && <div className="am-err">{error}</div>}
            <button type="submit" className="am-primary-btn full">
              {authMode === 'login' ? 'Sign In' : 'Create Account'}
            </button>
            <div className="am-switch-auth">
              {authMode === 'login' ? 'New to TuneBox?' : 'Already have an account?'}{' '}
              <button
                type="button"
                onClick={() => {
                  setAuthMode(authMode === 'login' ? 'register' : 'login');
                  setError('');
                }}
              >
                {authMode === 'login' ? 'Create Account' : 'Sign In'}
              </button>
            </div>
          </form>
        </div>
      )}

      {showCreate && (
        <div className="am-modal-backdrop" onClick={() => setShowCreate(false)}>
          <div className="am-modal" onClick={e => e.stopPropagation()}>
            <button type="button" className="am-modal-close" onClick={() => setShowCreate(false)}>
              <X size={18} />
            </button>
            <div className="am-modal-brand">
              <span className="am-brand-badge">
                <Plus size={14} />
              </span>
              <span>New Playlist</span>
            </div>
            <h2>Create a Playlist</h2>
            <p>Give your playlist a name.</p>
            <input
              placeholder="e.g. Tamil Night Drive"
              value={playlistName}
              onChange={e => setPlaylistName(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && createPlaylist()}
            />
            <button type="button" className="am-primary-btn full" onClick={createPlaylist}>
              Create Playlist
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

createRoot(document.getElementById('root')).render(<App />);
