require('dotenv').config();
const express = require('express');
const multer = require('multer');
const cors = require('cors');
const path = require('path');
const { v4: uuidv4 } = require('uuid');
const {
  S3Client,
  PutObjectCommand,
  ListObjectsV2Command,
  DeleteObjectCommand,
  GetObjectCommand,
} = require('@aws-sdk/client-s3');
const { getSignedUrl } = require('@aws-sdk/s3-request-presigner');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// AWS S3 Client Configuration
const s3Client = new S3Client({
  region: process.env.AWS_REGION,
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
  },
});

const BUCKET_NAME = process.env.AWS_S3_BUCKET_NAME;

// Multer configuration for file uploads (memory storage — we stream to S3)
const storage = multer.memoryStorage();
const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB limit
  fileFilter: (req, file, cb) => {
    const allowedTypes = [
      'image/jpeg',
      'image/png',
      'image/gif',
      'image/webp',
      'image/svg+xml',
    ];
    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Only image files (JPEG, PNG, GIF, WebP, SVG) are allowed.'));
    }
  },
});

// In-memory store for user profiles (replace with a DB in production)
const usersStore = [];

// ─── ROUTES ─────────────────────────────────────────────────────────────────

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Upload a user profile with photo
app.post('/api/users', upload.single('photo'), async (req, res) => {
  try {
    const { fullName, email, phone, bio } = req.body;

    if (!fullName || !email) {
      return res.status(400).json({ error: 'Full name and email are required.' });
    }

    let photoUrl = null;
    let s3Key = null;

    if (req.file) {
      const ext = path.extname(req.file.originalname);
      s3Key = `users/${uuidv4()}${ext}`;

      const uploadParams = {
        Bucket: BUCKET_NAME,
        Key: s3Key,
        Body: req.file.buffer,
        ContentType: req.file.mimetype,
      };

      await s3Client.send(new PutObjectCommand(uploadParams));

      // Generate a pre-signed URL valid for 1 hour
      photoUrl = await getSignedUrl(
        s3Client,
        new GetObjectCommand({ Bucket: BUCKET_NAME, Key: s3Key }),
        { expiresIn: 3600 }
      );
    }

    const user = {
      id: uuidv4(),
      fullName,
      email,
      phone: phone || '',
      bio: bio || '',
      photoKey: s3Key,
      photoUrl,
      createdAt: new Date().toISOString(),
    };

    usersStore.push(user);

    res.status(201).json({ message: 'User created successfully!', user });
  } catch (err) {
    console.error('Upload error:', err);
    res.status(500).json({ error: err.message || 'Failed to upload.' });
  }
});

// Upload additional media files for a user
app.post('/api/users/:userId/media', upload.single('media'), async (req, res) => {
  try {
    const { userId } = req.params;
    const user = usersStore.find((u) => u.id === userId);
    if (!user) return res.status(404).json({ error: 'User not found.' });

    if (!req.file) return res.status(400).json({ error: 'No file provided.' });

    const ext = path.extname(req.file.originalname);
    const s3Key = `media/${userId}/${uuidv4()}${ext}`;

    await s3Client.send(
      new PutObjectCommand({
        Bucket: BUCKET_NAME,
        Key: s3Key,
        Body: req.file.buffer,
        ContentType: req.file.mimetype,
      })
    );

    const url = await getSignedUrl(
      s3Client,
      new GetObjectCommand({ Bucket: BUCKET_NAME, Key: s3Key }),
      { expiresIn: 3600 }
    );

    if (!user.media) user.media = [];
    user.media.push({ key: s3Key, url, uploadedAt: new Date().toISOString() });

    res.status(201).json({ message: 'Media uploaded!', media: { key: s3Key, url } });
  } catch (err) {
    console.error('Media upload error:', err);
    res.status(500).json({ error: err.message || 'Failed to upload media.' });
  }
});

// List all users
app.get('/api/users', async (req, res) => {
  try {
    // Refresh pre-signed URLs (handle S3 errors gracefully)
    for (const user of usersStore) {
      if (user.photoKey) {
        try {
          user.photoUrl = await getSignedUrl(
            s3Client,
            new GetObjectCommand({ Bucket: BUCKET_NAME, Key: user.photoKey }),
            { expiresIn: 3600 }
          );
        } catch (urlErr) {
          console.warn(`Failed to refresh photo URL for user ${user.id}:`, urlErr.message);
        }
      }
      if (user.media) {
        for (const m of user.media) {
          try {
            m.url = await getSignedUrl(
              s3Client,
              new GetObjectCommand({ Bucket: BUCKET_NAME, Key: m.key }),
              { expiresIn: 3600 }
            );
          } catch (urlErr) {
            console.warn(`Failed to refresh media URL:`, urlErr.message);
          }
        }
      }
    }
    res.json(usersStore);
  } catch (err) {
    console.error('List users error:', err);
    res.status(500).json({ error: 'Failed to list users.' });
  }
});

// Delete a user and their S3 objects
app.delete('/api/users/:userId', async (req, res) => {
  try {
    const idx = usersStore.findIndex((u) => u.id === req.params.userId);
    if (idx === -1) return res.status(404).json({ error: 'User not found.' });

    const user = usersStore[idx];

    // Delete profile photo from S3
    if (user.photoKey) {
      await s3Client.send(
        new DeleteObjectCommand({ Bucket: BUCKET_NAME, Key: user.photoKey })
      );
    }

    // Delete media files from S3
    if (user.media) {
      for (const m of user.media) {
        await s3Client.send(
          new DeleteObjectCommand({ Bucket: BUCKET_NAME, Key: m.key })
        );
      }
    }

    usersStore.splice(idx, 1);
    res.json({ message: 'User deleted successfully.' });
  } catch (err) {
    console.error('Delete error:', err);
    res.status(500).json({ error: 'Failed to delete user.' });
  }
});

// List S3 bucket contents
app.get('/api/storage', async (req, res) => {
  try {
    const data = await s3Client.send(
      new ListObjectsV2Command({ Bucket: BUCKET_NAME })
    );
    const objects = (data.Contents || []).map((obj) => ({
      key: obj.Key,
      size: obj.Size,
      lastModified: obj.LastModified,
    }));
    res.json({ totalObjects: objects.length, objects });
  } catch (err) {
    console.error('Storage list error:', err.message);
    // Return empty list with warning if AccessDenied (IAM permission issue)
    if (err.name === 'AccessDenied') {
      return res.json({
        totalObjects: 0,
        objects: [],
        warning: 'S3 ListBucket permission denied. Add s3:ListBucket to your IAM policy.',
      });
    }
    res.status(500).json({ error: 'Failed to list storage.' });
  }
});

// Error handling middleware
app.use((err, req, res, next) => {
  if (err instanceof multer.MulterError) {
    return res.status(400).json({ error: `Upload error: ${err.message}` });
  }
  if (err) {
    return res.status(500).json({ error: err.message });
  }
  next();
});

app.listen(PORT, () => {
  console.log(`🚀 Server running at http://localhost:${PORT}`);
  console.log(`📦 S3 Bucket: ${BUCKET_NAME}`);
  console.log(`🌍 Region: ${process.env.AWS_REGION}`);
});
