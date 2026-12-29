import express from 'express';
import path from 'path';
import fs from 'fs';
import { createServer as createViteServer } from 'vite';

const PORT = 3000;
const DATA_DIR = path.join(process.cwd(), 'data');
const DATA_FILE = path.join(DATA_DIR, 'site-data.json');
const UPLOADS_DIR = path.join(process.cwd(), 'public', 'uploads');
const PORTFOLIO_DATA_FILE = path.join(process.cwd(), 'src', 'data', 'portfolioData.ts');

const CLOUD_KV_APP_KEY = 'jjjl9fer';
const CLOUD_MEDIA_KEY = 'aliou_portfolio_media_v2';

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
  personalInfo?: any;
  experiences?: any[];
  projects?: any[];
  skills?: any[];
  updatedAt?: number;
}

function loadSiteData(): SiteData {
  try {
    if (fs.existsSync(DATA_FILE)) {
      const content = fs.readFileSync(DATA_FILE, 'utf-8');
      const parsed = JSON.parse(content);
      // Never return a broken legacy relative /uploads/ path if the file is missing on disk
      if (
        parsed.profilePhoto &&
        typeof parsed.profilePhoto === 'string' &&
        parsed.profilePhoto.startsWith('/uploads/')
      ) {
        const cleanRel = parsed.profilePhoto.split('?')[0].replace(/^\/+/, '');
        const diskPath = path.join(process.cwd(), 'public', cleanRel);
        if (fs.existsSync(diskPath)) {
          // Convert existing disk file to self-contained base64 dataURL so it works everywhere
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
        profilePhoto: parsed.profilePhoto || null,
        profilePhotoTimestamp: parsed.profilePhotoTimestamp,
        profilePhotoReset: parsed.profilePhotoReset || false,
        projectPhotos: parsed.projectPhotos || {},
        driveUrl: parsed.driveUrl || null,
        personalInfo: parsed.personalInfo || null,
        experiences: parsed.experiences || null,
        projects: parsed.projects || null,
        skills: parsed.skills || null,
        updatedAt: parsed.updatedAt || Date.now(),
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

// Persist profile photo directly into src/data/portfolioData.ts so static builds & exports include it
function updatePortfolioSourcePhoto(photoDataUrl: string) {
  try {
    if (!fs.existsSync(PORTFOLIO_DATA_FILE)) return;
    const content = fs.readFileSync(PORTFOLIO_DATA_FILE, 'utf-8');
    const updated = content.replace(
      /photoUrl:\s*"[^"]*"/,
      `photoUrl: ${JSON.stringify(photoDataUrl)}`
    );
    if (updated !== content) {
      fs.writeFileSync(PORTFOLIO_DATA_FILE, updated, 'utf-8');
    }
  } catch (err) {
    console.warn('Could not update portfolioData.ts photoUrl:', err);
  }
}

// Helper to save base64 dataURL to disk
function saveBase64Image(dataUrl: string, targetPath: string): boolean {
  try {
    const matches = dataUrl.match(/^data:([A-Za-z-+\/]+);base64,(.+)$/);
    if (!matches || matches.length !== 3) {
      return false;
    }
    const buffer = Buffer.from(matches[2], 'base64');
    fs.writeFileSync(targetPath, buffer);
    return true;
  } catch (err) {
    console.error('Failed to write image file:', err);
    return false;
  }
}

// Cloud backup sync from server so restarts or external static frontends stay in sync
async function pushStateToCloud(data: SiteData) {
  try {
    const res = await fetch('https://bytebin.lucko.me/post', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (res.ok) {
      const json = (await res.json()) as { key?: string };
      if (json && json.key) {
        await fetch(
          `https://keyvalue.immanuel.co/api/KeyVal/UpdateValue/${CLOUD_KV_APP_KEY}/${CLOUD_MEDIA_KEY}/${json.key}`,
          { method: 'POST', body: '' }
        ).catch(() => {});
        await fetch('https://ntfy.sh/aliou_mbow_portfolio_media_v2', {
          method: 'POST',
          body: json.key,
        }).catch(() => {});
      }
    }
  } catch (err) {
    // Non-blocking cloud backup
  }
}

async function restoreStateFromCloudIfNeeded() {
  try {
    const current = loadSiteData();
    if (current.profilePhoto) return;

    const kvRes = await fetch(
      `https://keyvalue.immanuel.co/api/KeyVal/GetValue/${CLOUD_KV_APP_KEY}/${CLOUD_MEDIA_KEY}`
    );
    if (!kvRes.ok) return;
    const rawKey = (await kvRes.text()).replace(/^"+|"+$/g, '').trim();
    if (!rawKey || rawKey === 'RESET' || rawKey.length < 5) return;

    const blobRes = await fetch(`https://bytebin.lucko.me/${rawKey}`);
    if (!blobRes.ok) return;
    const cloudData = (await blobRes.json()) as Partial<SiteData>;

    if (cloudData && (cloudData.profilePhoto || cloudData.personalInfo || cloudData.experiences)) {
      const merged: SiteData = {
        ...current,
        ...cloudData,
        projectPhotos: { ...(current.projectPhotos || {}), ...(cloudData.projectPhotos || {}) },
      };
      saveSiteData(merged);
      if (merged.profilePhoto && merged.profilePhoto.startsWith('data:image/')) {
        saveBase64Image(merged.profilePhoto, path.join(UPLOADS_DIR, 'profile.jpg'));
        saveBase64Image(merged.profilePhoto, path.join(process.cwd(), 'public', 'photo.jpg'));
        updatePortfolioSourcePhoto(merged.profilePhoto);
      }
      console.log('[CloudSync] Restored portfolio media & content from cloud storage');
    }
  } catch (err) {
    // Ignore on offline boot
  }
}

async function startServer() {
  await restoreStateFromCloudIfNeeded();

  const app = express();

  // Support large base64 photo uploads (up to 50MB)
  app.use(express.json({ limit: '50mb' }));
  app.use(express.urlencoded({ extended: true, limit: '50mb' }));

  // Enable CORS for all origins (ensures Android, iPhone, Vercel, and shared links can fetch media)
  app.use((req, res, next) => {
    res.header('Access-Control-Allow-Origin', '*');
    res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
    res.header('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept, Authorization');
    if (req.method === 'OPTIONS') {
      return res.sendStatus(200);
    }
    next();
  });

  // Dynamic fallback for /uploads/profile.jpg and /photo.jpg so image tags never 404
  app.get(['/uploads/profile.jpg', '/photo.jpg'], (req, res, next) => {
    const diskUploadPath = path.join(UPLOADS_DIR, 'profile.jpg');
    if (fs.existsSync(diskUploadPath)) {
      res.setHeader('Cache-Control', 'no-cache');
      return res.sendFile(diskUploadPath);
    }
    const siteData = loadSiteData();
    if (siteData.profilePhoto && siteData.profilePhoto.startsWith('data:image/')) {
      const matches = siteData.profilePhoto.match(/^data:([A-Za-z-+\/]+);base64,(.+)$/);
      if (matches && matches.length === 3) {
        const buffer = Buffer.from(matches[2], 'base64');
        res.setHeader('Content-Type', matches[1]);
        res.setHeader('Cache-Control', 'no-cache');
        return res.send(buffer);
      }
    }
    next();
  });

  // Serve uploads and portfolio images statically
  app.use('/uploads', express.static(UPLOADS_DIR));
  app.use('/images', express.static(path.join(process.cwd(), 'public', 'images')));

  // --- API Routes ---

  // Health check
  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', timestamp: Date.now() });
  });

  // Get current shared media configuration
  app.get('/api/media', (req, res) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
    const data = loadSiteData();
    res.json(data);
  });

  // Upload or update profile photo (shared for all visitors across Android, iPhone, PC)
  app.post('/api/media/profile', (req, res) => {
    const { photo } = req.body;
    if (!photo || typeof photo !== 'string') {
      return res.status(400).json({ error: 'Photo dataUrl ou URL requise' });
    }

    const timestamp = Date.now();
    const uploadFilePath = path.join(UPLOADS_DIR, 'profile.jpg');
    const publicDefaultPath = path.join(process.cwd(), 'public', 'photo.jpg');
    const distDefaultPath = path.join(process.cwd(), 'dist', 'photo.jpg');
    const distUploadPath = path.join(process.cwd(), 'dist', 'uploads', 'profile.jpg');

    if (photo.startsWith('data:image/')) {
      // Save binary copy to disk as well
      const saved = saveBase64Image(photo, uploadFilePath);
      if (saved) {
        try {
          fs.copyFileSync(uploadFilePath, publicDefaultPath);
        } catch (e) {
          // ignore
        }
        try {
          const distUploadsDir = path.join(process.cwd(), 'dist', 'uploads');
          if (!fs.existsSync(distUploadsDir)) {
            fs.mkdirSync(distUploadsDir, { recursive: true });
          }
          fs.copyFileSync(uploadFilePath, distUploadPath);
          if (fs.existsSync(path.join(process.cwd(), 'dist'))) {
            fs.copyFileSync(uploadFilePath, distDefaultPath);
          }
        } catch (e) {
          // ignore if dist not built
        }
      }
    }

    // Store the full Base64 dataURL (or direct https URL) in site-data.json so it never 404s
    const siteData = loadSiteData();
    siteData.profilePhoto = photo;
    siteData.profilePhotoTimestamp = timestamp;
    siteData.profilePhotoReset = false;
    saveSiteData(siteData);

    // Also embed in portfolioData.ts source file
    updatePortfolioSourcePhoto(photo);

    // Push to cloud storage asynchronously
    pushStateToCloud(siteData);

    console.log(`[Media] Profile photo updated successfully for all visitors (timestamp: ${timestamp})`);

    return res.json({
      success: true,
      profilePhoto: siteData.profilePhoto,
      timestamp,
    });
  });

  // Upload or update a project photo
  app.post('/api/media/projects', (req, res) => {
    const { projectId, photo } = req.body;
    if (!projectId || !photo) {
      return res.status(400).json({ error: 'projectId et photo requis' });
    }

    const timestamp = Date.now();
    const sanitizedId = String(projectId).replace(/[^a-zA-Z0-9_-]/g, '_');
    const filename = `project_${sanitizedId}.jpg`;
    const uploadFilePath = path.join(UPLOADS_DIR, filename);

    if (photo.startsWith('data:image/')) {
      saveBase64Image(photo, uploadFilePath);
      try {
        const distUploadPath = path.join(process.cwd(), 'dist', 'uploads', filename);
        fs.copyFileSync(uploadFilePath, distUploadPath);
      } catch (e) {
        // Ignored if dist not built yet
      }
    }

    const siteData = loadSiteData();
    if (!siteData.projectPhotos) {
      siteData.projectPhotos = {};
    }
    // Store full base64 dataURL or direct URL so it works across all domains and mobile devices
    siteData.projectPhotos[projectId] = photo;
    saveSiteData(siteData);
    pushStateToCloud(siteData);

    console.log(`[Media] Project photo for "${projectId}" updated (timestamp: ${timestamp})`);

    return res.json({
      success: true,
      projectId,
      photoUrl: photo,
    });
  });

  // Update shared Google Drive link
  app.post('/api/media/drive-url', (req, res) => {
    const { driveUrl } = req.body;
    const siteData = loadSiteData();
    siteData.driveUrl = driveUrl || null;
    saveSiteData(siteData);
    pushStateToCloud(siteData);
    return res.json({ success: true, driveUrl: siteData.driveUrl });
  });

  // Reset profile photo to original default
  app.post('/api/media/reset-profile', (req, res) => {
    const siteData = loadSiteData();
    siteData.profilePhoto = null;
    siteData.profilePhotoReset = true;
    siteData.profilePhotoTimestamp = Date.now();
    saveSiteData(siteData);
    updatePortfolioSourcePhoto('');
    pushStateToCloud(siteData);
    return res.json({ success: true });
  });

  // Reset project photo
  app.post('/api/media/reset-project', (req, res) => {
    const { projectId } = req.body;
    const siteData = loadSiteData();
    if (siteData.projectPhotos && siteData.projectPhotos[projectId]) {
      delete siteData.projectPhotos[projectId];
      saveSiteData(siteData);
      pushStateToCloud(siteData);
    }
    return res.json({ success: true });
  });

  // --- Dynamic Content API Routes ---
  app.get('/api/content', (req, res) => {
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

  app.post('/api/content/personal-info', (req, res) => {
    const { personalInfo } = req.body;
    const siteData = loadSiteData();
    siteData.personalInfo = personalInfo;
    saveSiteData(siteData);
    pushStateToCloud(siteData);
    console.log('[Content] Personal info updated on server');
    res.json({ success: true, personalInfo: siteData.personalInfo });
  });

  app.post('/api/content/experiences', (req, res) => {
    const { experiences } = req.body;
    const siteData = loadSiteData();
    siteData.experiences = experiences;
    saveSiteData(siteData);
    pushStateToCloud(siteData);
    console.log(`[Content] Experiences updated on server (${experiences?.length || 0} items)`);
    res.json({ success: true, experiences: siteData.experiences });
  });

  app.post('/api/content/projects', (req, res) => {
    const { projects } = req.body;
    const siteData = loadSiteData();
    siteData.projects = projects;
    saveSiteData(siteData);
    pushStateToCloud(siteData);
    console.log('[Content] Projects updated on server');
    res.json({ success: true, projects: siteData.projects });
  });

  app.post('/api/content/skills', (req, res) => {
    const { skills } = req.body;
    const siteData = loadSiteData();
    siteData.skills = skills;
    saveSiteData(siteData);
    pushStateToCloud(siteData);
    console.log('[Content] Skills updated on server');
    res.json({ success: true, skills: siteData.skills });
  });

  app.post('/api/content/reset', (req, res) => {
    const siteData = loadSiteData();
    delete siteData.personalInfo;
    delete siteData.experiences;
    delete siteData.projects;
    delete siteData.skills;
    saveSiteData(siteData);
    pushStateToCloud(siteData);
    console.log('[Content] Content reset on server');
    res.json({ success: true });
  });

  // --- Vite Dev or Static Production Serving ---
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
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
