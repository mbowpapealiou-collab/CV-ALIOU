import { useState, useEffect } from 'react';
import { personalInfo as defaultPersonalInfo } from '../data/portfolioData';

const STORAGE_KEY = 'aliou_profile_photo';
const TIMESTAMP_KEY = 'aliou_profile_photo_ts';
const EVENT_NAME = 'aliou_photo_updated';
const PROJECT_EVENT_NAME = 'aliou_project_photo_updated';
export const DEFAULT_PHOTO = '';

// Shared backend URL & Cloud Sync Pointers for universal cross-device visibility (Android, iPhone, external PCs, Vercel)
const BACKEND_FALLBACK_URL = 'https://ais-pre-hbn74f6nh5h5hqlnlip7i6-905892281788.europe-west2.run.app';
const CLOUD_KV_APP_KEY = 'jjjl9fer';
const CLOUD_MEDIA_KEY = 'aliou_portfolio_media_v2';
const CLOUD_NTFY_TOPIC = 'aliou_mbow_portfolio_media_v2';

// Convert Google Drive file sharing links to direct high-speed image URLs that work in <img> on Android, iPhone & PC
export function normalizePhotoUrl(url: string | null | undefined): string {
  if (!url || typeof url !== 'string') return '';
  const trimmed = url.trim();
  if (!trimmed) return '';

  // Reject legacy ephemeral relative /uploads/ paths that cause broken images on external devices / Vercel
  if (trimmed.startsWith('/uploads/')) {
    return '';
  }

  // Handle Google Drive file URLs: https://drive.google.com/file/d/FILE_ID/view...
  const driveFileMatch = trimmed.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/);
  if (driveFileMatch && driveFileMatch[1]) {
    return `https://lh3.googleusercontent.com/d/${driveFileMatch[1]}=w1000`;
  }

  // Handle Google Drive open/uc URLs: https://drive.google.com/open?id=FILE_ID or uc?id=FILE_ID
  const driveIdMatch = trimmed.match(/drive\.google\.com\/(?:open|uc|thumbnail)\?.*id=([a-zA-Z0-9_-]+)/);
  if (driveIdMatch && driveIdMatch[1]) {
    return `https://lh3.googleusercontent.com/d/${driveIdMatch[1]}=w1000`;
  }

  if (
    /^data:image\/(jpeg|png|webp|gif);base64,/i.test(trimmed) ||
    trimmed.startsWith('https://') ||
    (trimmed.startsWith('/') && !trimmed.startsWith('//'))
  ) {
    return trimmed;
  }

  return '';
}

// Resilient API fetcher that verifies JSON Content-Type (prevents Vercel SPA rewrite HTML from being treated as JSON)
async function fetchServerMedia(endpoint: string, options?: RequestInit): Promise<Response | null> {
  try {
    const res = await fetch(endpoint, {
      ...options,
      headers: {
        Accept: 'application/json',
        ...(options?.headers || {}),
      },
    });
    const contentType = res.headers.get('content-type') || '';
    if (res.ok && contentType.includes('application/json')) {
      return res;
    }
  } catch {
    // Local relative endpoint unavailable, try fallback
  }

  try {
    const fullUrl = `${BACKEND_FALLBACK_URL}${endpoint}`;
    const res = await fetch(fullUrl, {
      ...options,
      headers: {
        Accept: 'application/json',
        ...(options?.headers || {}),
      },
    });
    const contentType = res.headers.get('content-type') || '';
    if (res.ok && contentType.includes('application/json')) {
      return res;
    }
  } catch {
    // Fallback unavailable
  }

  return null;
}

// Cloud Sync helper: Pushes media state directly from browser to global CDN so Vercel & mobile visitors see it
async function pushMediaToCloud(payload: {
  profilePhoto: string | null;
  profilePhotoTimestamp?: number;
  profilePhotoReset?: boolean;
  projectPhotos?: Record<string, string>;
  driveUrl?: string | null;
}): Promise<boolean> {
  try {
    // First merge with existing cloud state if any so we don't overwrite other fields
    let existing: Record<string, any> = {};
    try {
      const currentCloud = await fetchMediaFromCloud();
      if (currentCloud) {
        existing = currentCloud;
      }
    } catch {
      // ignore
    }

    const merged = {
      ...existing,
      ...payload,
      projectPhotos: {
        ...(existing.projectPhotos || {}),
        ...(payload.projectPhotos || {}),
      },
      updatedAt: Date.now(),
    };

    const postRes = await fetch('https://bytebin.lucko.me/post', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(merged),
    });

    if (!postRes.ok) return false;
    const postData = await postRes.json();
    const key = postData?.key;
    if (!key || typeof key !== 'string') return false;

    await Promise.allSettled([
      fetch(
        `https://keyvalue.immanuel.co/api/KeyVal/UpdateValue/${CLOUD_KV_APP_KEY}/${CLOUD_MEDIA_KEY}/${key}`,
        { method: 'POST', body: '' }
      ),
      fetch(`https://ntfy.sh/${CLOUD_NTFY_TOPIC}`, {
        method: 'POST',
        body: key,
      }),
    ]);

    return true;
  } catch (err) {
    console.warn('[CloudSync] Erreur synchronisation cloud:', err);
    return false;
  }
}

// Cloud Sync reader: Reads latest media state from global CDN (works on Android, iPhone, PC, Vercel, AI Studio)
async function fetchMediaFromCloud(): Promise<Record<string, any> | null> {
  let blobKey = '';

  // 1. Try primary fast KV pointer
  try {
    const kvRes = await fetch(
      `https://keyvalue.immanuel.co/api/KeyVal/GetValue/${CLOUD_KV_APP_KEY}/${CLOUD_MEDIA_KEY}?_t=${Date.now()}`,
      { cache: 'no-store' }
    );
    if (kvRes.ok) {
      const text = (await kvRes.text()).replace(/^"+|"+$/g, '').trim();
      if (text && text.length >= 5) {
        blobKey = text;
      }
    }
  } catch {
    // Try secondary pointer
  }

  // 2. Fallback to ntfy topic pointer if primary pointer wasn't reached
  if (!blobKey) {
    try {
      const ntfyRes = await fetch(`https://ntfy.sh/${CLOUD_NTFY_TOPIC}/json?poll=1&since=all`, {
        cache: 'no-store',
      });
      if (ntfyRes.ok) {
        const lines = (await ntfyRes.text()).trim().split('\n').filter(Boolean);
        if (lines.length > 0) {
          const lastMsg = JSON.parse(lines[lines.length - 1]);
          if (lastMsg?.message && typeof lastMsg.message === 'string' && lastMsg.message.length >= 5) {
            blobKey = lastMsg.message.trim();
          }
        }
      }
    } catch {
      // ignore
    }
  }

  if (!blobKey || blobKey === 'RESET') return null;

  try {
    const blobRes = await fetch(`https://bytebin.lucko.me/${blobKey}`);
    if (blobRes.ok) {
      return await blobRes.json();
    }
  } catch {
    // ignore
  }

  return null;
}

// In-memory cache for live synchronization
let cachedProfilePhoto: string | null = null;
const cachedProjectPhotos: Record<string, string> = {};

export function getProfilePhoto(): string {
  if (cachedProfilePhoto !== null && cachedProfilePhoto !== '') {
    return cachedProfilePhoto;
  }
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      // Clean up broken legacy /uploads/ paths automatically
      if (saved.startsWith('/uploads/')) {
        localStorage.removeItem(STORAGE_KEY);
      } else {
        const normalized = normalizePhotoUrl(saved);
        if (normalized) {
          cachedProfilePhoto = normalized;
          return normalized;
        }
      }
    }
  } catch (err) {
    console.error('Erreur lecture photo localStorage', err);
  }

  // Fallback to embedded photo in portfolioData.ts if present
  const embedded = normalizePhotoUrl(defaultPersonalInfo.photoUrl);
  if (embedded) {
    cachedProfilePhoto = embedded;
    return embedded;
  }

  return '';
}

export function saveProfilePhotoLocally(photoUrl: string, timestamp?: number): void {
  try {
    const normalized = normalizePhotoUrl(photoUrl);
    cachedProfilePhoto = normalized;
    if (normalized) {
      localStorage.setItem(STORAGE_KEY, normalized);
      localStorage.setItem(TIMESTAMP_KEY, String(timestamp || Date.now()));
    } else {
      localStorage.removeItem(STORAGE_KEY);
    }
    window.dispatchEvent(new CustomEvent(EVENT_NAME, { detail: normalized }));
  } catch (err) {
    console.error('Erreur sauvegarde photo locale', err);
  }
}

export async function saveProfilePhoto(rawInputUrl: string): Promise<boolean> {
  const dataUrl = normalizePhotoUrl(rawInputUrl);
  if (!dataUrl) {
    console.error("[Sécurité] Format d'image ou URL invalide");
    return false;
  }

  const timestamp = Date.now();

  // 1. Instantly update locally with the self-contained base64 or direct URL (never overwrite with /uploads/)
  saveProfilePhotoLocally(dataUrl, timestamp);

  // 2. Sync to Server AND Cloud in parallel so ALL visitors (Android, iPhone, PC, Vercel, Shared Link) see it
  await Promise.allSettled([
    fetchServerMedia('/api/media/profile', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ photo: dataUrl }),
    }),
    pushMediaToCloud({
      profilePhoto: dataUrl,
      profilePhotoTimestamp: timestamp,
      profilePhotoReset: false,
    }),
  ]);

  return true;
}

export async function resetProfilePhoto(): Promise<void> {
  try {
    const timestamp = Date.now();
    cachedProfilePhoto = '';
    localStorage.removeItem(STORAGE_KEY);
    localStorage.setItem(TIMESTAMP_KEY, String(timestamp));
    window.dispatchEvent(new CustomEvent(EVENT_NAME, { detail: '' }));

    await Promise.allSettled([
      fetchServerMedia('/api/media/reset-profile', { method: 'POST' }),
      pushMediaToCloud({
        profilePhoto: null,
        profilePhotoTimestamp: timestamp,
        profilePhotoReset: true,
      }),
    ]);
  } catch (err) {
    console.error('Erreur réinitialisation photo', err);
  }
}

// Universal mobile-safe image compressor (supports Android, iPhone Safari HEIC/JPEG/PNG/WebP, & Desktop)
export function compressImage(file: File, maxDimension = 600, quality = 0.84): Promise<string> {
  return new Promise((resolve, reject) => {
    const processImageElement = (img: HTMLImageElement, cleanup?: () => void) => {
      try {
        let width = img.naturalWidth || img.width;
        let height = img.naturalHeight || img.height;

        if (!width || !height) {
          if (cleanup) cleanup();
          reject(new Error('Dimensions image invalides'));
          return;
        }

        if (width > height) {
          if (width > maxDimension) {
            height = Math.round((height * maxDimension) / width);
            width = maxDimension;
          }
        } else {
          if (height > maxDimension) {
            width = Math.round((width * maxDimension) / height);
            height = maxDimension;
          }
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;

        const ctx = canvas.getContext('2d');
        if (!ctx) {
          if (cleanup) cleanup();
          reject(new Error('Canvas 2D non supporté'));
          return;
        }

        // Fill dark slate background in case of transparent PNG
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);

        let compressedDataUrl = canvas.toDataURL('image/jpeg', quality);
        // Ensure payload stays compact (< 95KB) for fast mobile 3G/4G sync & cloud storage
        if (compressedDataUrl.length > 95000) {
          compressedDataUrl = canvas.toDataURL('image/jpeg', 0.72);
        }
        if (compressedDataUrl.length > 95000) {
          compressedDataUrl = canvas.toDataURL('image/jpeg', 0.62);
        }

        if (cleanup) cleanup();
        resolve(compressedDataUrl);
      } catch (err) {
        if (cleanup) cleanup();
        reject(err);
      }
    };

    // Method 1: URL.createObjectURL (10x faster and prevents iOS Safari memory crashes on 12MP-48MP camera photos)
    if (typeof URL !== 'undefined' && URL.createObjectURL) {
      try {
        const objectUrl = URL.createObjectURL(file);
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => processImageElement(img, () => URL.revokeObjectURL(objectUrl));
        img.onerror = () => {
          URL.revokeObjectURL(objectUrl);
          // Fallback to FileReader if createObjectURL fails
          fallbackFileReader(file, processImageElement, reject);
        };
        img.src = objectUrl;
        return;
      } catch {
        // Fallback to FileReader
      }
    }

    fallbackFileReader(file, processImageElement, reject);
  });
}

function fallbackFileReader(
  file: File,
  processImageElement: (img: HTMLImageElement) => void,
  reject: (err: any) => void
) {
  const reader = new FileReader();
  reader.onload = (readerEvent) => {
    const result = readerEvent.target?.result as string;
    if (!result) {
      reject(new Error('Fichier vide'));
      return;
    }
    const img = new Image();
    img.onload = () => processImageElement(img);
    img.onerror = () => reject(new Error("Format d'image non supporté sur cet appareil"));
    img.src = result;
  };
  reader.onerror = (err) => reject(err);
  reader.readAsDataURL(file);
}

// Project photos storage helpers
export function getProjectPhoto(projectId: string, defaultImage: string): string {
  if (cachedProjectPhotos[projectId]) {
    return cachedProjectPhotos[projectId];
  }
  try {
    const saved = localStorage.getItem(`aliou_proj_${projectId}`);
    if (saved) {
      if (saved.startsWith('/uploads/')) {
        localStorage.removeItem(`aliou_proj_${projectId}`);
      } else {
        const normalized = normalizePhotoUrl(saved);
        if (normalized) {
          cachedProjectPhotos[projectId] = normalized;
          return normalized;
        }
      }
    }
  } catch (err) {
    console.error('Erreur lecture photo projet', err);
  }
  return defaultImage;
}

export async function saveProjectPhoto(projectId: string, rawDataUrl: string): Promise<boolean> {
  try {
    const dataUrl = normalizePhotoUrl(rawDataUrl);
    if (!dataUrl) return false;

    cachedProjectPhotos[projectId] = dataUrl;
    localStorage.setItem(`aliou_proj_${projectId}`, dataUrl);
    window.dispatchEvent(new CustomEvent(PROJECT_EVENT_NAME, { detail: { projectId, dataUrl } }));

    await Promise.allSettled([
      fetchServerMedia('/api/media/projects', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ projectId, photo: dataUrl }),
      }),
      pushMediaToCloud({
        profilePhoto: getProfilePhoto() || null,
        projectPhotos: {
          ...cachedProjectPhotos,
          [projectId]: dataUrl,
        },
      }),
    ]);
    return true;
  } catch (err) {
    console.error('Erreur sauvegarde photo projet', err);
    return true;
  }
}

export async function resetProjectPhoto(projectId: string): Promise<void> {
  try {
    delete cachedProjectPhotos[projectId];
    localStorage.removeItem(`aliou_proj_${projectId}`);
    window.dispatchEvent(new CustomEvent(PROJECT_EVENT_NAME, { detail: { projectId, dataUrl: null } }));

    await fetchServerMedia('/api/media/reset-project', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ projectId }),
    });
  } catch (err) {
    console.error('Erreur reset photo projet', err);
  }
}

// Global server & cloud sync: runs on boot, on tab focus, and periodically
let isSyncing = false;
let SyncIntervalStarted = false;

export async function syncMediaWithServer(force = false) {
  if (isSyncing && !force) return;
  isSyncing = true;

  try {
    const [serverRes, cloudData] = await Promise.all([
      fetchServerMedia('/api/media'),
      fetchMediaFromCloud(),
    ]);

    let serverData: Record<string, any> | null = null;
    if (serverRes && serverRes.ok) {
      try {
        serverData = await serverRes.json();
      } catch {
        serverData = null;
      }
    }

    // Determine the freshest source of truth between Server and Cloud
    const serverTs = Number(serverData?.profilePhotoTimestamp || serverData?.updatedAt || 0);
    const cloudTs = Number(cloudData?.profilePhotoTimestamp || cloudData?.updatedAt || 0);

    const bestSource = cloudTs > serverTs ? cloudData : serverData || cloudData;
    const secondarySource = cloudTs > serverTs ? serverData : cloudData;

    const remotePhoto =
      normalizePhotoUrl(bestSource?.profilePhoto) ||
      normalizePhotoUrl(secondarySource?.profilePhoto);

    const isExplicitlyReset =
      bestSource?.profilePhotoReset === true && !remotePhoto;

    const currentLocalPhoto = getProfilePhoto();

    if (remotePhoto) {
      if (remotePhoto !== currentLocalPhoto) {
        saveProfilePhotoLocally(remotePhoto, Math.max(serverTs, cloudTs, Date.now()));
      }
      // If server didn't have it yet (e.g. after container restart), heal the server
      if (!normalizePhotoUrl(serverData?.profilePhoto)) {
        fetchServerMedia('/api/media/profile', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ photo: remotePhoto }),
        }).catch(() => {});
      }
      // If cloud didn't have it yet, heal the cloud
      if (!normalizePhotoUrl(cloudData?.profilePhoto)) {
        pushMediaToCloud({
          profilePhoto: remotePhoto,
          profilePhotoTimestamp: Math.max(serverTs, Date.now()),
        }).catch(() => {});
      }
    } else if (isExplicitlyReset) {
      cachedProfilePhoto = '';
      localStorage.removeItem(STORAGE_KEY);
      window.dispatchEvent(new CustomEvent(EVENT_NAME, { detail: '' }));
    } else if (currentLocalPhoto && currentLocalPhoto.startsWith('data:image/')) {
      // Self-healing: This browser already has Aliou's uploaded photo in localStorage,
      // but neither the server nor the cloud has it yet! Auto-publish it so all other devices see it!
      saveProfilePhoto(currentLocalPhoto).catch(() => {});
    }

    // Sync project photos from both server and cloud
    const mergedProjectPhotos: Record<string, string> = {
      ...(secondarySource?.projectPhotos || {}),
      ...(bestSource?.projectPhotos || {}),
    };
    Object.entries(mergedProjectPhotos).forEach(([projId, url]) => {
      const validUrl = normalizePhotoUrl(url);
      if (validUrl && cachedProjectPhotos[projId] !== validUrl) {
        cachedProjectPhotos[projId] = validUrl;
        localStorage.setItem(`aliou_proj_${projId}`, validUrl);
        window.dispatchEvent(
          new CustomEvent(PROJECT_EVENT_NAME, { detail: { projectId: projId, dataUrl: validUrl } })
        );
      }
    });

    // Sync Google Drive URL
    const remoteDriveUrl = bestSource?.driveUrl || secondarySource?.driveUrl;
    if (remoteDriveUrl && typeof remoteDriveUrl === 'string') {
      localStorage.setItem('aliou_drive_url', remoteDriveUrl);
    }
  } catch (err) {
    // Offline fallback uses local cache
  } finally {
    isSyncing = false;
  }
}

function ensureAutoSyncListeners() {
  if (SyncIntervalStarted || typeof window === 'undefined') return;
  SyncIntervalStarted = true;

  window.addEventListener('focus', () => syncMediaWithServer(true));
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') {
      syncMediaWithServer(true);
    }
  });
  setInterval(() => {
    syncMediaWithServer();
  }, 20000);
}

export function useProjectPhotos() {
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    syncMediaWithServer();
    ensureAutoSyncListeners();
    const handler = () => setRefreshKey((prev) => prev + 1);
    window.addEventListener(PROJECT_EVENT_NAME, handler);
    window.addEventListener('storage', handler);
    return () => {
      window.removeEventListener(PROJECT_EVENT_NAME, handler);
      window.removeEventListener('storage', handler);
    };
  }, []);

  const getPhoto = (projectId: string, defaultImage: string) => {
    return getProjectPhoto(projectId, defaultImage);
  };

  const uploadProjectPhoto = async (projectId: string, file: File): Promise<boolean> => {
    const isImage =
      !file.type ||
      file.type.startsWith('image/') ||
      /\.(jpe?g|png|webp|gif|heic|heif|bmp|avif)$/i.test(file.name);
    if (!isImage) {
      return false;
    }
    try {
      const compressed = await compressImage(file, 800, 0.82);
      await saveProjectPhoto(projectId, compressed);
      return true;
    } catch (err) {
      console.error('Erreur upload photo projet:', err);
      return false;
    }
  };

  return {
    refreshKey,
    getPhoto,
    uploadProjectPhoto,
    resetProjectPhoto,
  };
}

export function useProfilePhoto() {
  const [photoUrl, setPhotoUrl] = useState<string>(() => getProfilePhoto());
  const [isCustom, setIsCustom] = useState<boolean>(() => Boolean(getProfilePhoto()));

  useEffect(() => {
    syncMediaWithServer();
    ensureAutoSyncListeners();

    const handleUpdate = (e: Event) => {
      const customEvent = e as CustomEvent<string>;
      const newUrl = customEvent.detail !== undefined ? customEvent.detail : getProfilePhoto();
      setPhotoUrl(newUrl);
      setIsCustom(Boolean(newUrl));
    };

    const handleStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY) {
        const newUrl = getProfilePhoto();
        setPhotoUrl(newUrl);
        setIsCustom(Boolean(newUrl));
      }
    };

    window.addEventListener(EVENT_NAME, handleUpdate);
    window.addEventListener('storage', handleStorage);
    return () => {
      window.removeEventListener(EVENT_NAME, handleUpdate);
      window.removeEventListener('storage', handleStorage);
    };
  }, []);

  const handleUploadFile = async (file: File): Promise<boolean> => {
    const isImage =
      !file.type ||
      file.type.startsWith('image/') ||
      /\.(jpe?g|png|webp|gif|heic|heif|bmp|avif)$/i.test(file.name);
    if (!isImage) {
      return false;
    }

    try {
      const compressedDataUrl = await compressImage(file, 600, 0.84);
      if (compressedDataUrl) {
        const ok = await saveProfilePhoto(compressedDataUrl);
        return ok;
      }
      return false;
    } catch (err) {
      console.error('Erreur compression image:', err);
      return false;
    }
  };

  const handleSavePhotoUrl = async (url: string): Promise<boolean> => {
    return await saveProfilePhoto(url);
  };

  return {
    photoUrl,
    isCustom,
    uploadPhoto: handleUploadFile,
    savePhotoUrl: handleSavePhotoUrl,
    resetPhoto: resetProfilePhoto,
  };
}
