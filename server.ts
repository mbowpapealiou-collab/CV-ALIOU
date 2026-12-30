import crypto from 'crypto';
import express, { type NextFunction, type Request, type Response } from 'express';
import fs from 'fs';
import path from 'path';
import { createServer as createViteServer } from 'vite';

const PORT = 3000;
const DATA_DIR = path.resolve(process.cwd(), 'data');
const DATA_FILE = path.join(DATA_DIR, 'site-data.json');
const PUBLIC_DIR = path.resolve(process.cwd(), 'public');
const UPLOADS_DIR = path.resolve(PUBLIC_DIR, 'uploads');
const IMAGES_DIR = path.resolve(PUBLIC_DIR, 'images');

const ALLOWED_IMAGE_MIMES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
]);

const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

// Ensure storage directories exist
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}
if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

interface SiteData {
  profilePhoto: string | null;
  profilePhotoTimestamp?: number;
  profilePhotoReset?: boolean;
  projectPhotos: Record<string, string>;
  driveUrl: string | null;
  personalInfo?: unknown;
  experiences?: unknown[];
  projects?: unknown[];
  skills?: unknown[];
  updatedAt?: number;
}

function isInsideDir(baseDir: string, targetPath: string): boolean {
  const resolvedBase = path.resolve(baseDir);
  const resolvedTarget = path.resolve(targetPath);
  return resolvedTarget.startsWith(resolvedBase + path.sep);
}

function parseSafeImageDataUrl(dataUrl: string): { mime: string; buffer: Buffer } | null {
  const match = dataUrl.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,([A-Za-z0-9+/=]+)$/);
  if (!match) return null;
  const mime = match[1].toLowerCase();
  if (!ALLOWED_IMAGE_MIMES.has(mime)) return null;
  const buffer = Buffer.from(match[2], 'base64');
  if (!buffer.length || buffer.length > 4 * 1024 * 1024) return null;
  return { mime, buffer };
}

function isSafeHttpsUrl(value: string): boolean {
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

function isSafeDriveUrl(value: string): boolean {
  try {
    const parsed = new URL(value);
    return (
      parsed.protocol === 'https:' &&
      (parsed.hostname === 'drive.google.com' || parsed.hostname === 'docs.google.com')
    );
  } catch {
    return false;
  }
}

function sanitizeKey(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const cleaned = raw.trim().replace(/[^a-zA-Z0-9_-]/g, '_');
  if (!cleaned || cleaned.length > 80 || FORBIDDEN_KEYS.has(cleaned)) {
    return null;
  }
  return cleaned;
}

function loadSiteData(): SiteData {
  try {
    if (fs.existsSync(DATA_FILE)) {
      const content = fs.readFileSync(DATA_FILE, 'utf-8');
      const parsed = JSON.parse(content);
      if (
        parsed.profilePhoto &&
        typeof parsed.profilePhoto === 'string' &&
        parsed.profilePhoto.startsWith('/uploads/')
      ) {
        const cleanRel = parsed.profilePhoto.split('?')[0].replace(/^\/+/, '');
        const diskPath = path.resolve(PUBLIC_DIR, cleanRel);
        if (isInsideDir(UPLOADS_DIR, diskPath) && fs.existsSync(diskPath)) {
          try {
            const buf = fs.readFileSync(diskPath);
            parsed.profilePhoto = `data:image/jpeg;base64,${buf.toString('base64')}`;
          } catch {
            parsed.profilePhoto = null;
          }
        } else {
          parsed.profilePhoto = null;
        }
      }
      return {
        profilePhoto: typeof parsed.profilePhoto === 'string' ? parsed.profilePhoto : null,
        profilePhotoTimestamp:
          typeof parsed.profilePhotoTimestamp === 'number'
            ? parsed.profilePhotoTimestamp
            : undefined,
        profilePhotoReset: Boolean(parsed.profilePhotoReset),
        projectPhotos:
          parsed.projectPhotos && typeof parsed.projectPhotos === 'object'
            ? parsed.projectPhotos
            : {},
        driveUrl:
          typeof parsed.driveUrl === 'string' && isSafeDriveUrl(parsed.driveUrl)
            ? parsed.driveUrl
            : null,
        personalInfo: parsed.personalInfo || null,
        experiences: Array.isArray(parsed.experiences) ? parsed.experiences : undefined,
        projects: Array.isArray(parsed.projects) ? parsed.projects : undefined,
        skills: Array.isArray(parsed.skills) ? parsed.skills : undefined,
        updatedAt: typeof parsed.updatedAt === 'number' ? parsed.updatedAt : Date.now(),
      };
    }
  } catch (err) {
    console.error('Error loading site data:', err);
  }
  return {
    profilePhoto: null,
    projectPhotos: {},
    driveUrl: null,
  };
}

function saveSiteData(data: SiteData) {
  try {
    data.updatedAt = Date.now();
    fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2), 'utf-8');
  } catch (err) {
    console.error('Error saving site data:', err);
  }
}

function saveValidatedImage(dataUrl: string, targetPath: string): boolean {
  if (!isInsideDir(UPLOADS_DIR, targetPath) && targetPath !== path.join(PUBLIC_DIR, 'photo.jpg')) {
    return false;
  }
  const parsed = parseSafeImageDataUrl(dataUrl);
  if (!parsed) return false;
  try {
    fs.writeFileSync(targetPath, parsed.buffer);
    return true;
  } catch (err) {
    console.error('Failed to write image file:', err);
    return false;
  }
}

function requireAdminToken(req: Request, res: Response, next: NextFunction) {
  const configuredToken = process.env.ADMIN_API_TOKEN?.trim();
  if (!configuredToken) {
    return res.status(403).json({ error: 'API d’administration désactivée' });
  }

  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Authentification requise' });
  }

  const provided = authHeader.slice('Bearer '.length).trim();
  const expectedBuf = Buffer.from(configuredToken, 'utf-8');
  const providedBuf = Buffer.from(provided, 'utf-8');

  if (
    expectedBuf.length !== providedBuf.length ||
    !crypto.timingSafeEqual(expectedBuf, providedBuf)
  ) {
    return res.status(403).json({ error: 'Accès refusé' });
  }

  return next();
}

function isAllowedOrigin(origin: string | undefined, host: string | undefined): boolean {
  if (!origin || !host) return false;
  try {
    const originHost = new URL(origin).host;
    return originHost === host;
  } catch {
    return false;
  }
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  // Bounded body limits to prevent oversized payload abuse
  app.use(express.json({ limit: '5mb' }));
  app.use(express.urlencoded({ extended: true, limit: '5mb' }));

  // Security headers (iframe-compatible: no X-Frame-Options or frame-ancestors restriction)
  app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    res.setHeader('Content-Security-Policy', "object-src 'none'; base-uri 'self';");

    const origin = req.headers.origin;
    const reqHost = (req.headers['x-forwarded-host'] as string | undefined) || req.headers.host;
    if (origin && isAllowedOrigin(origin, reqHost)) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Vary', 'Origin');
      res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Requested-With');
      if (req.method === 'OPTIONS') {
        return res.sendStatus(204);
      }
    }
    return next();
  });

  // Safe image fallback for legacy /uploads/profile.jpg and /photo.jpg
  app.get(['/uploads/profile.jpg', '/photo.jpg'], (req, res, next) => {
    const diskUploadPath = path.resolve(UPLOADS_DIR, 'profile.jpg');
    if (isInsideDir(UPLOADS_DIR, diskUploadPath) && fs.existsSync(diskUploadPath)) {
      res.setHeader('Cache-Control', 'no-cache');
      return res.sendFile(diskUploadPath);
    }
    const siteData = loadSiteData();
    if (siteData.profilePhoto && siteData.profilePhoto.startsWith('data:image/')) {
      const parsed = parseSafeImageDataUrl(siteData.profilePhoto);
      if (parsed) {
        res.setHeader('Content-Type', parsed.mime);
        res.setHeader('Cache-Control', 'no-cache');
        return res.send(parsed.buffer);
      }
    }
    return next();
  });

  // Serve static portfolio assets
  app.use('/uploads', express.static(UPLOADS_DIR, { dotfiles: 'ignore' }));
  app.use('/images', express.static(IMAGES_DIR, { dotfiles: 'ignore' }));

  // --- API Routes ---

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', timestamp: Date.now() });
  });

  app.get('/api/media', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
    res.json(loadSiteData());
  });

  app.get('/api/content', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
    const data = loadSiteData();
    res.json({
      personalInfo: data.personalInfo || null,
      experiences: data.experiences || null,
      projects: data.projects || null,
      skills: data.skills || null,
      driveUrl: data.driveUrl || null,
      profilePhoto: data.profilePhoto || null,
      projectPhotos: data.projectPhotos || {},
      updatedAt: data.updatedAt || null,
    });
  });

  // Protected mutation routes (require server-side ADMIN_API_TOKEN)
  app.post('/api/media/profile', requireAdminToken, (req, res) => {
    const { photo } = req.body ?? {};
    if (!photo || typeof photo !== 'string') {
      return res.status(400).json({ error: 'Photo dataUrl ou URL https requise' });
    }

    const isDataImage = photo.startsWith('data:image/');
    if (isDataImage) {
      if (!parseSafeImageDataUrl(photo)) {
        return res.status(400).json({ error: 'Format image non autorisé (JPG, PNG, WebP ou GIF max 4 Mo)' });
      }
      const uploadFilePath = path.resolve(UPLOADS_DIR, 'profile.jpg');
      saveValidatedImage(photo, uploadFilePath);
    } else if (!isSafeHttpsUrl(photo)) {
      return res.status(400).json({ error: 'URL image invalide (https:// requis)' });
    }

    const timestamp = Date.now();
    const siteData = loadSiteData();
    siteData.profilePhoto = photo;
    siteData.profilePhotoTimestamp = timestamp;
    siteData.profilePhotoReset = false;
    saveSiteData(siteData);

    return res.json({
      success: true,
      profilePhoto: siteData.profilePhoto,
      timestamp,
    });
  });

  app.post('/api/media/projects', requireAdminToken, (req, res) => {
    const { projectId, photo } = req.body ?? {};
    const sanitizedId = sanitizeKey(projectId);
    if (!sanitizedId || !photo || typeof photo !== 'string') {
      return res.status(400).json({ error: 'projectId et photo valides requis' });
    }

    if (photo.startsWith('data:image/')) {
      if (!parseSafeImageDataUrl(photo)) {
        return res.status(400).json({ error: 'Format image non autorisé' });
      }
      const filename = `project_${sanitizedId}.jpg`;
      const uploadFilePath = path.resolve(UPLOADS_DIR, filename);
      if (!isInsideDir(UPLOADS_DIR, uploadFilePath)) {
        return res.status(400).json({ error: 'Chemin de fichier invalide' });
      }
      saveValidatedImage(photo, uploadFilePath);
    } else if (!isSafeHttpsUrl(photo)) {
      return res.status(400).json({ error: 'URL image invalide (https:// requis)' });
    }

    const siteData = loadSiteData();
    siteData.projectPhotos = {
      ...(siteData.projectPhotos || {}),
      [sanitizedId]: photo,
    };
    saveSiteData(siteData);

    return res.json({
      success: true,
      projectId: sanitizedId,
      photoUrl: photo,
    });
  });

  app.post('/api/media/drive-url', requireAdminToken, (req, res) => {
    const { driveUrl } = req.body ?? {};
    if (driveUrl !== null && driveUrl !== undefined && (typeof driveUrl !== 'string' || !isSafeDriveUrl(driveUrl))) {
      return res.status(400).json({ error: 'URL Google Drive invalide' });
    }
    const siteData = loadSiteData();
    siteData.driveUrl = driveUrl || null;
    saveSiteData(siteData);
    return res.json({ success: true, driveUrl: siteData.driveUrl });
  });

  app.post('/api/media/reset-profile', requireAdminToken, (_req, res) => {
    const siteData = loadSiteData();
    siteData.profilePhoto = null;
    siteData.profilePhotoReset = true;
    siteData.profilePhotoTimestamp = Date.now();
    saveSiteData(siteData);
    return res.json({ success: true });
  });

  app.post('/api/media/reset-project', requireAdminToken, (req, res) => {
    const sanitizedId = sanitizeKey(req.body?.projectId);
    if (!sanitizedId) {
      return res.status(400).json({ error: 'projectId invalide' });
    }
    const siteData = loadSiteData();
    if (siteData.projectPhotos && Object.prototype.hasOwnProperty.call(siteData.projectPhotos, sanitizedId)) {
      delete siteData.projectPhotos[sanitizedId];
      saveSiteData(siteData);
    }
    return res.json({ success: true });
  });

  app.post('/api/content/personal-info', requireAdminToken, (req, res) => {
    const { personalInfo } = req.body ?? {};
    if (!personalInfo || typeof personalInfo !== 'object' || Array.isArray(personalInfo)) {
      return res.status(400).json({ error: 'personalInfo invalide' });
    }
    const siteData = loadSiteData();
    siteData.personalInfo = personalInfo;
    saveSiteData(siteData);
    return res.json({ success: true, personalInfo: siteData.personalInfo });
  });

  app.post('/api/content/experiences', requireAdminToken, (req, res) => {
    const { experiences } = req.body ?? {};
    if (!Array.isArray(experiences)) {
      return res.status(400).json({ error: 'experiences doit être une liste' });
    }
    const siteData = loadSiteData();
    siteData.experiences = experiences;
    saveSiteData(siteData);
    return res.json({ success: true, experiences: siteData.experiences });
  });

  app.post('/api/content/projects', requireAdminToken, (req, res) => {
    const { projects } = req.body ?? {};
    if (!Array.isArray(projects)) {
      return res.status(400).json({ error: 'projects doit être une liste' });
    }
    const siteData = loadSiteData();
    siteData.projects = projects;
    saveSiteData(siteData);
    return res.json({ success: true, projects: siteData.projects });
  });

  app.post('/api/content/skills', requireAdminToken, (req, res) => {
    const { skills } = req.body ?? {};
    if (!Array.isArray(skills)) {
      return res.status(400).json({ error: 'skills doit être une liste' });
    }
    const siteData = loadSiteData();
    siteData.skills = skills;
    saveSiteData(siteData);
    return res.json({ success: true, skills: siteData.skills });
  });

  app.post('/api/content/reset', requireAdminToken, (_req, res) => {
    const siteData = loadSiteData();
    delete siteData.personalInfo;
    delete siteData.experiences;
    delete siteData.projects;
    delete siteData.skills;
    saveSiteData(siteData);
    return res.json({ success: true });
  });

  // --- Vite Dev or Static Production Serving ---
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath, { dotfiles: 'ignore' }));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[Server] Portfolio running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('[Server] Failed to start server:', err);
  process.exit(1);
});
