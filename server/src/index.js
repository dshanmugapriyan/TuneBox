import 'dotenv/config';
import express from 'express';
import http from 'http';
import cors from 'cors';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { Server } from 'socket.io';

const allowedOrigin = (origin, cb) => {
  if (!origin) return cb(null, true);
  const configured = (process.env.CLIENT_URL || '').split(',').map(s => s.trim()).filter(Boolean);
  const isLocalDev = /^https?:\/\/(localhost|127\.0\.0\.1|10\.\d+\.\d+\.\d+|192\.168\.\d+\.\d+|172\.(1[6-9]|2\d|3[01])\.\d+\.\d+)(:\d+)?$/i.test(origin);
  if (configured.includes(origin) || isLocalDev) return cb(null, true);
  return cb(new Error('Not allowed by CORS'));
};

const app = express();
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: allowedOrigin } });
app.use(cors({ origin: allowedOrigin }));
app.use(express.json());

const songSchema = new mongoose.Schema({
  title: String,
  artist: String,
  album: String,
  genre: String,
  language: String,
  cover: String,
  audioUrl: String,
  youtubeId: { type: String, index: true },
  source: { type: String, default: 'audio' },
  plays: { type: Number, default: 0 }
}, { timestamps: true });
const userSchema = new mongoose.Schema({ name:String, email:{type:String,unique:true}, password:String, favorites:[String], playlists:[{name:String, description:String, songs:[String], isPublic:{type:Boolean,default:false}}] }, {timestamps:true});
const Song = mongoose.model('Song', songSchema);
const User = mongoose.model('User', userSchema);

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const demoSongs = [
 { _id:'demo-1', title:'Midnight City', artist:'M83', album:'Hurry Up, We\'re Dreaming', genre:'Electronic', cover:'https://images.unsplash.com/photo-1519608487953-e999c86e7455?w=600', audioUrl:'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3', source:'audio', plays:9821 },
 { _id:'demo-2', title:'Golden Hour', artist:'JVKE', album:'this is what ____ feels like', genre:'Pop', cover:'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=600', audioUrl:'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3', source:'audio', plays:8750 },
 { _id:'demo-3', title:'Weightless', artist:'Marconi Union', album:'Weightless', genre:'Ambient', cover:'https://images.unsplash.com/photo-1519608487953-e999c86e7455?w=600', audioUrl:'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3', source:'audio', plays:7432 },
 { _id:'demo-4', title:'Electric Feel', artist:'MGMT', album:'Oracular Spectacular', genre:'Indie', cover:'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?w=600', audioUrl:'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-4.mp3', source:'audio', plays:6910 },
 { _id:'demo-5', title:'Ocean Drive', artist:'Duke Dumont', album:'EP1', genre:'Electronic', cover:'https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?w=600', audioUrl:'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-5.mp3', source:'audio', plays:6210 },
 { _id:'demo-6', title:'Sunset Lover', artist:'Petit Biscuit', album:'Presence', genre:'Chill', cover:'https://images.unsplash.com/photo-1500534623283-312aade485b7?w=600', audioUrl:'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-6.mp3', source:'audio', plays:5900 }
];
const demoUsers = new Map();
const tokenFor = user => jwt.sign({ id:user._id || user.id, email:user.email }, process.env.JWT_SECRET || 'dev-secret-change-me', { expiresIn:'7d' });
const auth = async (req,res,next) => { try { const token=(req.headers.authorization||'').replace('Bearer ',''); const data=jwt.verify(token, process.env.JWT_SECRET || 'dev-secret-change-me'); req.user = mongoose.connection.readyState === 1 && mongoose.isValidObjectId(data.id) ? await User.findById(data.id) : demoUsers.get(data.id); if(!req.user) return res.status(401).json({message:'User not found'}); next(); } catch { res.status(401).json({message:'Please sign in to continue'}); } };

const htmlEntities = { '&amp;':'&', '&quot;':'"', '&#39;':"'", '&lt;':'<', '&gt;':'>' };
const decodeHtml = (str='') => str.replace(/&(amp|quot|#39|lt|gt);/g, m => htmlEntities[m] || m);

const extractYoutubeId = (input='') => {
  const trimmed = String(input).trim();
  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) return trimmed;
  try {
    const u = new URL(trimmed);
    if (u.hostname.includes('youtu.be')) {
      const id = u.pathname.split('/').filter(Boolean)[0];
      return /^[a-zA-Z0-9_-]{11}$/.test(id || '') ? id : null;
    }
    const v = u.searchParams.get('v');
    if (v && /^[a-zA-Z0-9_-]{11}$/.test(v)) return v;
    const parts = u.pathname.split('/').filter(Boolean);
    const idx = parts.findIndex(p => ['embed', 'shorts', 'live'].includes(p));
    if (idx !== -1 && /^[a-zA-Z0-9_-]{11}$/.test(parts[idx + 1] || '')) return parts[idx + 1];
  } catch {}
  return null;
};

const hasYoutubeKey = () => {
  const key = (process.env.YOUTUBE_API_KEY || '').trim();
  return Boolean(key && !key.startsWith('replace_'));
};

const getTrendingSongs = async () => {
  if (mongoose.connection.readyState === 1) return Song.find().sort({ plays: -1 }).limit(30);
  return [...demoSongs].sort((a, b) => b.plays - a.plays).slice(0, 30);
};

const ytCache = new Map();
const YT_CACHE_TTL = 15 * 60 * 1000;
const getCachedYt = key => {
  const entry = ytCache.get(key);
  if (!entry) return null;
  if (Date.now() - entry.at > YT_CACHE_TTL) {
    ytCache.delete(key);
    return null;
  }
  return entry.data;
};
const setCachedYt = (key, data) => {
  ytCache.set(key, { at: Date.now(), data });
  return data;
};

const isEmbeddableInIndia = v => {
  if (v.status?.embeddable === false) return false;
  const rr = v.contentDetails?.regionRestriction;
  if (rr?.blocked?.includes('IN')) return false;
  if (rr?.allowed && !rr.allowed.includes('IN')) return false;
  return true;
};

const mapYoutubeVideosToSongs = async (items, { defaultAlbum = 'YouTube Music', defaultGenre = 'Tamil', useStats = false } = {}) => {
  const videoIds = items.map(item => (typeof item.id === 'string' ? item.id : item.id?.videoId)).filter(Boolean);
  const savedMap = new Map();
  if (mongoose.connection.readyState === 1 && videoIds.length) {
    const existing = await Song.find({ youtubeId: { $in: videoIds } });
    for (const s of existing) savedMap.set(s.youtubeId, s);
  }
  return items.map(item => {
    const youtubeId = typeof item.id === 'string' ? item.id : item.id?.videoId;
    const saved = savedMap.get(youtubeId);
    const thumbs = item.snippet?.thumbnails || {};
    const statPlays = useStats ? Number(item.statistics?.viewCount || 0) : 0;
    return {
      _id: saved ? saved._id : `yt-${youtubeId}`,
      youtubeId,
      source: 'youtube',
      title: saved?.title || decodeHtml(item.snippet?.title || 'Untitled'),
      artist: saved?.artist || decodeHtml(item.snippet?.channelTitle || 'YouTube'),
      album: saved?.album || defaultAlbum,
      genre: saved?.genre || defaultGenre,
      cover:
        saved?.cover ||
        thumbs.maxres?.url ||
        thumbs.high?.url ||
        thumbs.medium?.url ||
        thumbs.default?.url ||
        `https://i.ytimg.com/vi/${youtubeId}/hqdefault.jpg`,
      plays: saved?.plays || statPlays || 0
    };
  });
};

const LANGUAGE_CHANNELS = {
  Tamil: ['UCLbdVvreihwZRL6kwuEUYsA'],
  Malayalam: ['UChRi1dpwnsZcIo1LSwzY0Iw', 'UCoRF8GByEjmM_yHwUGIDGyQ'],
  Hindi: ['UCq-Fj5jknLsUf-MWSy4_brA', 'UC56gTxNs4f9xZ7Pa2i5xNzg'],
  Telugu: ['UCNApqoVYJbYSrni4YsbXzyQ', 'UCnJjcn5FrgrOEp5_N45ZLEQ'],
  English: ['UC2pmfLm7iq6Ov1UwYrWYkZA', 'UCe4LM_eKc9ywRmVuBm5pjQg']
};

const parseYoutubeRss = (xml, lang) => {
  const entries = [...xml.matchAll(/<entry>([\s\S]*?)<\/entry>/g)].map(m => m[1]);
  const items = [];
  for (const entry of entries) {
    const youtubeId = entry.match(/<yt:videoId>([^<]+)<\/yt:videoId>/)?.[1]?.trim();
    const rawTitle = entry.match(/<media:title>([^<]+)<\/media:title>/)?.[1] || entry.match(/<title>([^<]+)<\/title>/)?.[1] || 'Untitled';
    const rawArtist = entry.match(/<author>\s*<name>([^<]+)<\/name>/)?.[1] || 'YouTube';
    const thumb = entry.match(/<media:thumbnail[^>]*url="([^"]+)"/)?.[1];
    const views = Number(entry.match(/<media:statistics[^>]*views="(\d+)"/)?.[1] || 0);
    if (!youtubeId) continue;
    const title = decodeHtml(rawTitle);
    if (/#shorts\b/i.test(title)) continue;
    items.push({
      _id: `yt-${youtubeId}`,
      youtubeId,
      source: 'youtube',
      title,
      artist: decodeHtml(rawArtist),
      album: `${lang} Hits`,
      genre: lang,
      language: lang,
      cover: thumb || `https://i.ytimg.com/vi/${youtubeId}/hqdefault.jpg`,
      plays: views
    });
  }
  return items;
};

const fetchChannelLanguageFeed = async lang => {
  const cacheKey = `lang:${lang}`;
  const cached = getCachedYt(cacheKey);
  if (cached) return cached;

  const targetLangs = lang === 'All' ? Object.keys(LANGUAGE_CHANNELS) : LANGUAGE_CHANNELS[lang] ? [lang] : [];
  if (!targetLangs.length) return [];

  const fetches = [];
  for (const l of targetLangs) {
    for (const cid of LANGUAGE_CHANNELS[l]) {
      fetches.push(
        fetch(`https://www.youtube.com/feeds/videos.xml?channel_id=${cid}`)
          .then(r => (r.ok ? r.text() : ''))
          .then(xml => (xml ? parseYoutubeRss(xml, l) : []))
          .catch(() => [])
      );
    }
  }
  const chunks = await Promise.all(fetches);
  const seen = new Set();
  const merged = [];
  const maxLen = Math.max(0, ...chunks.map(c => c.length));
  for (let i = 0; i < maxLen; i++) {
    for (const chunk of chunks) {
      const item = chunk[i];
      if (!item || seen.has(item.youtubeId)) continue;
      seen.add(item.youtubeId);
      merged.push(item);
    }
  }
  return setCachedYt(cacheKey, merged);
};

app.get('/api/health', (_,res)=>res.json({status:'ok', service:'TuneBox API'}));
app.get('/api/youtube/status', (_,res)=>res.json({configured:hasYoutubeKey()}));

app.get('/api/youtube/by-language', async (req, res) => {
  const raw = String(req.query.lang || 'All').trim();
  const lang = Object.keys(LANGUAGE_CHANNELS).find(k => k.toLowerCase() === raw.toLowerCase()) || 'All';
  try {
    const items = await fetchChannelLanguageFeed(lang);
    res.json({ configured: true, language: lang, items });
  } catch (err) {
    res.status(502).json({ configured: true, language: lang, items: [], message: err.message });
  }
});

app.get('/api/youtube/trending', async (_req, res) => {
  if (!hasYoutubeKey()) {
    return res.status(503).json({ configured: false, items: [], message: 'YOUTUBE_API_KEY is not set in server/.env' });
  }
  const cached = getCachedYt('trending:IN');
  if (cached) return res.json({ configured: true, items: cached, cached: true });

  const url = new URL('https://www.googleapis.com/youtube/v3/videos');
  url.searchParams.set('part', 'snippet,status,contentDetails,statistics');
  url.searchParams.set('chart', 'mostPopular');
  url.searchParams.set('videoCategoryId', '10');
  url.searchParams.set('regionCode', 'IN');
  url.searchParams.set('maxResults', '30');
  url.searchParams.set('key', process.env.YOUTUBE_API_KEY.trim());

  try {
    const response = await fetch(url);
    const data = await response.json();
    if (!response.ok) {
      return res.status(response.status).json({
        configured: true,
        items: [],
        message: data?.error?.message || 'YouTube trending request failed'
      });
    }
    const items = (data.items || []).filter(isEmbeddableInIndia);
    const songs = await mapYoutubeVideosToSongs(items, {
      defaultAlbum: 'YouTube Trending',
      defaultGenre: 'Trending',
      useStats: true
    });
    setCachedYt('trending:IN', songs);
    res.json({ configured: true, items: songs });
  } catch (err) {
    res.status(502).json({ configured: true, items: [], message: err.message });
  }
});

app.get('/api/youtube/search', async (req, res) => {
  if (!hasYoutubeKey()) {
    return res.status(503).json({
      configured: false,
      message: 'YOUTUBE_API_KEY is not set in server/.env'
    });
  }
  const q = String(req.query.q || 'tamil hit songs').trim();
  const cacheKey = `search:${q.toLowerCase()}`;
  const cached = getCachedYt(cacheKey);
  if (cached) return res.json({ configured: true, items: cached, cached: true });

  const url = new URL('https://www.googleapis.com/youtube/v3/search');
  url.searchParams.set('part', 'snippet');
  url.searchParams.set('type', 'video');
  url.searchParams.set('videoCategoryId', '10');
  url.searchParams.set('videoEmbeddable', 'true');
  url.searchParams.set('regionCode', 'IN');
  url.searchParams.set('maxResults', '20');
  url.searchParams.set('q', q);
  url.searchParams.set('key', process.env.YOUTUBE_API_KEY.trim());

  try {
    const response = await fetch(url);
    const data = await response.json();
    if (!response.ok) {
      const msg = data?.error?.message || 'YouTube Data API request failed';
      if (response.status === 403 && /quota/i.test(msg)) {
        const stored = mongoose.connection.readyState === 1 ? await Song.find({ source: 'youtube' }) : demoSongs.filter(s => s.source === 'youtube');
        const feedAll = await fetchChannelLanguageFeed('All');
        const pool = [...stored, ...feedAll];
        const terms = q.toLowerCase().split(/\s+/).filter(Boolean);
        const matched = pool.filter(s =>
          terms.some(t => [s.title, s.artist, s.album, s.genre, s.language].join(' ').toLowerCase().includes(t))
        );
        return res.json({ configured: true, items: matched, quotaExceeded: true });
      }
      return res.status(response.status).json({ configured: true, message: msg });
    }
    const rawItems = (data.items || []).filter(item => item.id?.videoId);
    const rawIds = rawItems.map(item => item.id.videoId);
    let allowedIds = new Set(rawIds);
    if (rawIds.length) {
      try {
        const vUrl = new URL('https://www.googleapis.com/youtube/v3/videos');
        vUrl.searchParams.set('part', 'status,contentDetails');
        vUrl.searchParams.set('id', rawIds.join(','));
        vUrl.searchParams.set('key', process.env.YOUTUBE_API_KEY.trim());
        const vRes = await fetch(vUrl);
        if (vRes.ok) {
          const vData = await vRes.json();
          allowedIds = new Set((vData.items || []).filter(isEmbeddableInIndia).map(v => v.id));
        }
      } catch {}
    }

    const items = rawItems.filter(item => allowedIds.has(item.id.videoId));
    const songs = await mapYoutubeVideosToSongs(items, { defaultAlbum: 'YouTube Music', defaultGenre: 'Tamil' });
    setCachedYt(cacheKey, songs);
    res.json({ configured: true, items: songs });
  } catch (err) {
    res.status(502).json({ configured: true, message: err.message });
  }
});

app.post('/api/songs/youtube', async (req, res) => {
  try {
    const youtubeId = extractYoutubeId(req.body.youtubeId || req.body.url || '');
    if (!youtubeId) return res.status(400).json({ message: 'Valid YouTube video URL or 11-character ID is required' });

    let { title, artist, album = 'YouTube Music', genre = 'Tamil', language, cover } = req.body;
    if (!title || !artist || !cover) {
      try {
        const oembedRes = await fetch(`https://www.youtube.com/oembed?url=${encodeURIComponent(`https://www.youtube.com/watch?v=${youtubeId}`)}&format=json`);
        if (oembedRes.ok) {
          const meta = await oembedRes.json();
          title = title || meta.title;
          artist = artist || meta.author_name;
          cover = cover || meta.thumbnail_url;
        }
      } catch {}
    }

    const payload = {
      youtubeId,
      source: 'youtube',
      title: (title || `YouTube Track (${youtubeId})`).trim(),
      artist: (artist || 'YouTube Artist').trim(),
      album: String(album).trim(),
      genre: String(genre).trim(),
      language: language ? String(language).trim() : undefined,
      cover: cover || `https://i.ytimg.com/vi/${youtubeId}/hqdefault.jpg`
    };

    if (mongoose.connection.readyState === 1) {
      let song = await Song.findOne({ youtubeId });
      if (!song) song = await Song.create(payload);
      return res.status(201).json(song);
    }

    let song = demoSongs.find(s => s.youtubeId === youtubeId);
    if (!song) {
      song = { _id: `yt-${youtubeId}`, ...payload, plays: 0 };
      demoSongs.unshift(song);
    }
    res.status(201).json(song);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

app.post('/api/auth/register', async (req,res)=>{
  try {
    const rawName = String(req.body?.name || '').trim();
    const rawEmail = String(req.body?.email || '').trim().toLowerCase();
    const password = String(req.body?.password || '');
    if (!rawName || rawName.length < 2) return res.status(400).json({ message: 'Name must be at least 2 characters' });
    if (!EMAIL_RE.test(rawEmail)) return res.status(400).json({ message: 'Please enter a valid email address' });
    if (password.length < 6) return res.status(400).json({ message: 'Password must be at least 6 characters' });

    let user;
    if (mongoose.connection.readyState === 1) {
      if (await User.findOne({ email: rawEmail })) return res.status(409).json({ message: 'Email already registered' });
      user = await User.create({ name: rawName, email: rawEmail, password: await bcrypt.hash(password, 10) });
    } else {
      if ([...demoUsers.values()].some(u => u.email === rawEmail)) return res.status(409).json({ message: 'Email already registered' });
      user = { id: `local-${Date.now()}`, name: rawName, email: rawEmail, password: await bcrypt.hash(password, 10), favorites: [], playlists: [] };
      demoUsers.set(user.id, user);
    }
    res.status(201).json({
      token: tokenFor(user),
      user: { id: user._id || user.id, name: user.name, email: user.email, favorites: user.favorites, playlists: user.playlists },
      storage: mongoose.connection.readyState === 1 ? 'mongodb' : 'temporary-memory'
    });
  } catch (e) {
    if (e?.code === 11000) return res.status(409).json({ message: 'Email already registered' });
    res.status(500).json({ message: e.message });
  }
});

app.post('/api/auth/login', async (req,res)=>{
  try {
    const email = String(req.body?.email || '').trim().toLowerCase();
    const password = String(req.body?.password || '');
    if (!EMAIL_RE.test(email) || !password) return res.status(400).json({ message: 'Valid email and password are required' });

    const user = mongoose.connection.readyState === 1 ? await User.findOne({ email }) : [...demoUsers.values()].find(u => u.email === email);
    if (!user || !(await bcrypt.compare(password, user.password))) return res.status(401).json({ message: 'Incorrect email or password' });
    res.json({
      token: tokenFor(user),
      user: { id: user._id || user.id, name: user.name, email: user.email, favorites: user.favorites, playlists: user.playlists },
      storage: mongoose.connection.readyState === 1 ? 'mongodb' : 'temporary-memory'
    });
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});
app.get('/api/songs', async (req,res)=>{ const q=(req.query.q||'').toLowerCase(); const songs=mongoose.connection.readyState===1?await Song.find():demoSongs; res.json(songs.filter(s=>[s.title,s.artist,s.album,s.genre].some(v=>(v||'').toLowerCase().includes(q))).sort((a,b)=>b.plays-a.plays)); });
app.get('/api/songs/trending', async (_,res)=>res.json(await getTrendingSongs()));
app.post('/api/songs/:id/play', async (req,res)=>{ let song; if(mongoose.connection.readyState===1){ if(mongoose.isValidObjectId(req.params.id)) song=await Song.findByIdAndUpdate(req.params.id,{$inc:{plays:1}},{new:true}); } else { song=demoSongs.find(s=>s._id===req.params.id); if(song) song.plays++; } if(!song) return res.status(404).json({message:'Song not found'}); io.emit('trending:update', await getTrendingSongs()); res.json(song); });
app.get('/api/me',auth,(req,res)=>res.json({id:req.user._id||req.user.id,name:req.user.name,email:req.user.email,favorites:req.user.favorites,playlists:req.user.playlists}));
app.post('/api/me/favorites/:songId',auth,async(req,res)=>{ const list=req.user.favorites||[]; req.user.favorites=list.includes(req.params.songId)?list.filter(x=>x!==req.params.songId):[...list,req.params.songId]; await req.user.save?.(); res.json({favorites:req.user.favorites}); });
app.post('/api/me/playlists',auth,async(req,res)=>{ const {name,description=''}=req.body; if(!name?.trim()) return res.status(400).json({message:'Playlist name is required'}); req.user.playlists.push({name:name.trim(),description,songs:[],isPublic:false}); await req.user.save?.(); res.status(201).json({playlists:req.user.playlists}); });
app.post('/api/me/playlists/:index/songs/:songId',auth,async(req,res)=>{ const playlist=req.user.playlists[Number(req.params.index)]; if(!playlist) return res.status(404).json({message:'Playlist not found'}); if(!playlist.songs.includes(req.params.songId)) playlist.songs.push(req.params.songId); await req.user.save?.(); res.json({playlists:req.user.playlists}); });
app.get('/api/shared/:userId/:index',async(req,res)=>{ let user=mongoose.connection.readyState===1?await User.findById(req.params.userId):demoUsers.get(req.params.userId); const playlist=user?.playlists?.[Number(req.params.index)]; if(!playlist||!playlist.isPublic) return res.status(404).json({message:'Shared playlist not found'}); res.json({name:playlist.name,description:playlist.description,songs:playlist.songs}); });

io.on('connection',socket=>{ socket.emit('connected',{message:'Live trending updates enabled'}); });
const PORT=process.env.PORT||5000;
if(process.env.MONGODB_URI){ mongoose.connect(process.env.MONGODB_URI).then(()=>console.log('MongoDB connected')).catch(err=>console.warn('MongoDB unavailable; using temporary demo mode:',err.message)); }
server.listen(PORT,()=>console.log(`TuneBox API running on http://localhost:${PORT}`));
