const express = require('express');
const multer = require('multer');
const path = require('path');
const File = require('../models/File');
const User = require('../models/User');
const auth = require('../middleware/auth');
const { uploadToTelegram, streamFileFromTelegram, deleteFromTelegram, getTelegramFileUrl, getThumbnailBuffer } = require('../utils/telegram');

const router = express.Router();

// Multer config - memory storage (file goes to Telegram, not disk)
const storage = multer.memoryStorage();
const upload = multer({
  storage,
  limits: {
    fileSize: 2 * 1024 * 1024 * 1024 // 2GB limit (Telegram's limit)
  }
});

// POST /api/files/upload
router.post('/upload', auth, upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file provided' });
    }

    const { originalname, mimetype, buffer, size } = req.file;
    const ext = path.extname(originalname).slice(1).toLowerCase();
    const category = File.getCategoryFromMime(mimetype, originalname);

    // Upload to Telegram
    const { fileId, messageId, thumbnailFileId } = await uploadToTelegram(
      buffer, 
      originalname, 
      mimetype,
      category
    );

    // Save metadata to DB
    const file = new File({
      userId: req.user._id,
      fileName: originalname,
      originalName: originalname,
      fileSize: size,
      mimeType: mimetype,
      category,
      extension: ext,
      telegramFileId: fileId,
      telegramMessageId: messageId,
      thumbnailFileId: thumbnailFileId || null
    });

    await file.save();

    // Update user storage usage
    await User.findByIdAndUpdate(req.user._id, {
      $inc: { storageUsed: size }
    });

    res.status(201).json({ 
      message: 'File uploaded successfully',
      file: {
        id: file._id,
        fileName: file.fileName,
        fileSize: file.fileSize,
        category: file.category,
        mimeType: file.mimeType,
        extension: file.extension,
        uploadDate: file.uploadDate,
        hasThumbnail: !!file.thumbnailFileId
      }
    });
  } catch (error) {
    console.error('Upload error:', error);
    res.status(500).json({ error: 'Upload failed: ' + error.message });
  }
});

// GET /api/files
router.get('/', auth, async (req, res) => {
  try {
    const { 
      category, 
      search, 
      page = 1, 
      limit = 50, 
      sort = 'uploadDate', 
      order = 'desc',
      trash = false
    } = req.query;

    const query = { 
      userId: req.user._id, 
      isDeleted: trash === 'true' 
    };

    if (category && category !== 'all') {
      query.category = category;
    }

    if (search) {
      query.$or = [
        { fileName: { $regex: search, $options: 'i' } },
        { extension: { $regex: search, $options: 'i' } }
      ];
    }

    const sortObj = { [sort]: order === 'desc' ? -1 : 1 };
    const skip = (parseInt(page) - 1) * parseInt(limit);

    const [files, total] = await Promise.all([
      File.find(query)
        .sort(sortObj)
        .skip(skip)
        .limit(parseInt(limit))
        .lean(),
      File.countDocuments(query)
    ]);

    // Don't expose telegram IDs to frontend
    const safeFiles = files.map(f => ({
      id: f._id,
      fileName: f.fileName,
      fileSize: f.fileSize,
      category: f.category,
      mimeType: f.mimeType,
      extension: f.extension,
      uploadDate: f.uploadDate,
      deletedAt: f.deletedAt,
      hasThumbnail: !!f.thumbnailFileId
    }));

    res.json({
      files: safeFiles,
      pagination: {
        total,
        page: parseInt(page),
        limit: parseInt(limit),
        pages: Math.ceil(total / parseInt(limit))
      }
    });
  } catch (error) {
    console.error('List files error:', error);
    res.status(500).json({ error: 'Failed to retrieve files' });
  }
});

// GET /api/files/stats
router.get('/stats', auth, async (req, res) => {
  try {
    const userId = req.user._id;

    const [categoryCounts, user, recentFiles] = await Promise.all([
      File.aggregate([
        { $match: { userId, isDeleted: false } },
        { $group: { _id: '$category', count: { $sum: 1 }, size: { $sum: '$fileSize' } } }
      ]),
      User.findById(userId),
      File.find({ userId, isDeleted: false })
        .sort({ uploadDate: -1 })
        .limit(5)
        .lean()
    ]);

    const stats = {
      storageUsed: user.storageUsed,
      storageLimit: user.storageLimit,
      categories: {},
      recentFiles: recentFiles.map(f => ({
        id: f._id,
        fileName: f.fileName,
        fileSize: f.fileSize,
        category: f.category,
        mimeType: f.mimeType,
        extension: f.extension,
        uploadDate: f.uploadDate,
        hasThumbnail: !!f.thumbnailFileId
      }))
    };

    const allCategories = ['images', 'videos', 'documents', 'audio', 'archives', 'other'];
    allCategories.forEach(cat => {
      stats.categories[cat] = { count: 0, size: 0 };
    });

    categoryCounts.forEach(c => {
      stats.categories[c._id] = { count: c.count, size: c.size };
    });

    res.json(stats);
  } catch (error) {
    console.error('Stats error:', error);
    res.status(500).json({ error: 'Failed to get stats' });
  }
});

// GET /api/files/download/:id
router.get('/download/:id', auth, async (req, res) => {
  try {
    const file = await File.findOne({ 
      _id: req.params.id, 
      userId: req.user._id,
      isDeleted: false 
    });

    if (!file) {
      return res.status(404).json({ error: 'File not found' });
    }

    // Update last accessed
    await File.findByIdAndUpdate(file._id, { lastAccessed: new Date() });

    // Stream file from Telegram to user - no Telegram URLs exposed
    await streamFileFromTelegram(file.telegramFileId, res, file.fileName);
  } catch (error) {
    console.error('Download error:', error);
    if (!res.headersSent) {
      res.status(500).json({ error: 'Download failed' });
    }
  }
});

// GET /api/files/thumbnail/:id
router.get('/thumbnail/:id', auth, async (req, res) => {
  try {
    const file = await File.findOne({ 
      _id: req.params.id, 
      userId: req.user._id 
    });

    if (!file || !file.thumbnailFileId) {
      return res.status(404).json({ error: 'Thumbnail not found' });
    }

    const buffer = await getThumbnailBuffer(file.thumbnailFileId);
    if (!buffer) {
      return res.status(404).json({ error: 'Thumbnail unavailable' });
    }

    res.setHeader('Content-Type', 'image/jpeg');
    res.setHeader('Cache-Control', 'public, max-age=86400');
    res.send(buffer);
  } catch (error) {
    res.status(500).json({ error: 'Thumbnail fetch failed' });
  }
});

// GET /api/files/preview/:id
router.get('/preview/:id', auth, async (req, res) => {
  try {
    const file = await File.findOne({ 
      _id: req.params.id, 
      userId: req.user._id,
      isDeleted: false
    });

    if (!file) {
      return res.status(404).json({ error: 'File not found' });
    }

    // For preview, stream inline (not as attachment)
    const { getTelegramFileUrl } = require('../utils/telegram');
    const fetch = require('node-fetch');
    const fileUrl = await getTelegramFileUrl(file.telegramFileId);
    
    const response = await fetch(fileUrl);
    
    res.setHeader('Content-Disposition', `inline; filename="${encodeURIComponent(file.fileName)}"`);
    res.setHeader('Content-Type', file.mimeType);
    res.setHeader('Cache-Control', 'private, max-age=3600');
    
    const contentLength = response.headers.get('content-length');
    if (contentLength) res.setHeader('Content-Length', contentLength);
    
    response.body.pipe(res);
  } catch (error) {
    console.error('Preview error:', error);
    if (!res.headersSent) {
      res.status(500).json({ error: 'Preview failed' });
    }
  }
});

// PATCH /api/files/:id/rename
router.patch('/:id/rename', auth, async (req, res) => {
  try {
    const { fileName } = req.body;
    
    if (!fileName || !fileName.trim()) {
      return res.status(400).json({ error: 'File name is required' });
    }

    const file = await File.findOneAndUpdate(
      { _id: req.params.id, userId: req.user._id, isDeleted: false },
      { fileName: fileName.trim() },
      { new: true }
    );

    if (!file) {
      return res.status(404).json({ error: 'File not found' });
    }

    res.json({ 
      message: 'File renamed successfully',
      file: { id: file._id, fileName: file.fileName }
    });
  } catch (error) {
    res.status(500).json({ error: 'Rename failed' });
  }
});

// DELETE /api/files/:id (move to trash)
router.delete('/:id', auth, async (req, res) => {
  try {
    const file = await File.findOneAndUpdate(
      { _id: req.params.id, userId: req.user._id, isDeleted: false },
      { isDeleted: true, deletedAt: new Date() },
      { new: true }
    );

    if (!file) {
      return res.status(404).json({ error: 'File not found' });
    }

    res.json({ message: 'File moved to trash' });
  } catch (error) {
    res.status(500).json({ error: 'Delete failed' });
  }
});

// DELETE /api/files/:id/permanent
router.delete('/:id/permanent', auth, async (req, res) => {
  try {
    const file = await File.findOne({ 
      _id: req.params.id, 
      userId: req.user._id 
    });

    if (!file) {
      return res.status(404).json({ error: 'File not found' });
    }

    // Delete from Telegram
    await deleteFromTelegram(file.telegramMessageId);

    // Delete from DB
    await File.findByIdAndDelete(file._id);

    // Update user storage
    await User.findByIdAndUpdate(req.user._id, {
      $inc: { storageUsed: -file.fileSize }
    });

    res.json({ message: 'File permanently deleted' });
  } catch (error) {
    res.status(500).json({ error: 'Permanent delete failed' });
  }
});

// POST /api/files/:id/restore
router.post('/:id/restore', auth, async (req, res) => {
  try {
    const file = await File.findOneAndUpdate(
      { _id: req.params.id, userId: req.user._id, isDeleted: true },
      { isDeleted: false, deletedAt: null },
      { new: true }
    );

    if (!file) {
      return res.status(404).json({ error: 'File not found in trash' });
    }

    res.json({ message: 'File restored successfully' });
  } catch (error) {
    res.status(500).json({ error: 'Restore failed' });
  }
});

// POST /api/files/bulk-delete
router.post('/bulk-delete', auth, async (req, res) => {
  try {
    const { fileIds, permanent = false } = req.body;

    if (!fileIds || !Array.isArray(fileIds) || fileIds.length === 0) {
      return res.status(400).json({ error: 'File IDs required' });
    }

    if (permanent) {
      const files = await File.find({ 
        _id: { $in: fileIds }, 
        userId: req.user._id 
      });

      let totalSize = 0;
      for (const file of files) {
        await deleteFromTelegram(file.telegramMessageId);
        totalSize += file.fileSize;
      }

      await File.deleteMany({ _id: { $in: fileIds }, userId: req.user._id });
      await User.findByIdAndUpdate(req.user._id, { $inc: { storageUsed: -totalSize } });
    } else {
      await File.updateMany(
        { _id: { $in: fileIds }, userId: req.user._id, isDeleted: false },
        { isDeleted: true, deletedAt: new Date() }
      );
    }

    res.json({ message: `${fileIds.length} file(s) deleted` });
  } catch (error) {
    res.status(500).json({ error: 'Bulk delete failed' });
  }
});

module.exports = router;
