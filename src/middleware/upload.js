import multer from 'multer';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';

const UPLOAD_ROOT = path.join(process.cwd(), 'uploads');

const ALLOWED_MIME = new Set([
  'image/jpeg',
  'image/jpg',
  'image/pjpeg',
  'image/png',
  'image/webp',
  'image/gif',
  'image/heic',
  'image/heif',
]);

const ALLOWED_EXT = /\.(jpe?g|png|webp|gif|heic|heif)$/i;

const ensureDir = (dir) => {
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
};

const makeStorage = (subdirResolver) =>
  multer.diskStorage({
    destination: (req, file, cb) => {
      try {
        const subdir = subdirResolver(req);
        const dest = path.join(UPLOAD_ROOT, subdir);
        ensureDir(dest);
        cb(null, dest);
      } catch (err) {
        cb(err);
      }
    },
    filename: (req, file, cb) => {
      const ext = path.extname(file.originalname || '').toLowerCase();
      const safeExt = ALLOWED_EXT.test(ext) ? ext : '.jpg';
      const id = crypto.randomBytes(8).toString('hex');
      cb(null, `${Date.now()}-${id}${safeExt}`);
    },
  });

const fileFilter = (req, file, cb) => {
  const mimeOk = ALLOWED_MIME.has(file.mimetype);
  const extOk = ALLOWED_ENV_BYPASS_MIME(file);
  if (mimeOk || extOk) return cb(null, true);
  return cb(new Error(`Type non supporté (${file.mimetype || 'inconnu'})`));
};

const ALLOWED_ENV_BYPASS_MIME = (file) => {
  const generic = !file.mimetype
    || file.mimetype === 'application/octet-stream'
    || file.mimetype === 'application/binary';
  if (!generic) return false;
  return ALLOWED_EXT.test(file.originalname || '');
};

export const shopImageUpload = multer({
  storage: makeStorage((req) => {
    if (!req.shopId) throw new Error('No shop bound to user');
    return path.join('shops', req.shopId);
  }),
  fileFilter,
  limits: {
    fileSize: 15 * 1024 * 1024,
    files: 8,
  },
});

export const UPLOAD_DIR = UPLOAD_ROOT;

export const handleUploadErrors = (err, req, res, next) => {
  if (!err) return next();
  console.error('[UPLOAD ERROR]', err.code || '', err.message);
  if (err instanceof multer.MulterError) {
    let message = 'Erreur upload';
    switch (err.code) {
      case 'LIMIT_FILE_SIZE': message = 'Fichier trop volumineux (max 15 Mo)'; break;
      case 'LIMIT_FILE_COUNT': message = 'Trop de fichiers'; break;
      case 'LIMIT_UNEXPECTED_FILE': message = 'Champ de fichier invalide'; break;
    }
    return res.status(400).json({ success: false, message });
  }
  return res.status(400).json({ success: false, message: err.message || 'Erreur upload' });
};
