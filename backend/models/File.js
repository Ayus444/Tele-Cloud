const mongoose = require('mongoose');

const fileSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  fileName: {
    type: String,
    required: true,
    trim: true
  },
  originalName: {
    type: String,
    required: true
  },
  fileSize: {
    type: Number,
    required: true
  },
  mimeType: {
    type: String,
    required: true
  },
  category: {
    type: String,
    enum: ['images', 'videos', 'documents', 'audio', 'archives', 'other'],
    required: true,
    index: true
  },
  extension: {
    type: String,
    lowercase: true
  },
  telegramFileId: {
    type: String,
    required: true
  },
  telegramMessageId: {
    type: Number,
    required: true
  },
  thumbnailFileId: {
    type: String,
    default: null
  },
  isDeleted: {
    type: Boolean,
    default: false,
    index: true
  },
  deletedAt: {
    type: Date,
    default: null
  },
  uploadDate: {
    type: Date,
    default: Date.now,
    index: true
  },
  lastAccessed: {
    type: Date,
    default: Date.now
  }
});

fileSchema.index({ userId: 1, isDeleted: 1, uploadDate: -1 });
fileSchema.index({ userId: 1, category: 1, isDeleted: 1 });
fileSchema.index({ fileName: 'text', originalName: 'text' });

// Static method to get category from mime type
fileSchema.statics.getCategoryFromMime = function(mimeType, filename) {
  const ext = filename.split('.').pop().toLowerCase();
  
  if (/^image\//.test(mimeType) || ['jpg','jpeg','png','gif','webp','svg','bmp','ico'].includes(ext)) {
    return 'images';
  }
  if (/^video\//.test(mimeType) || ['mp4','mkv','mov','avi','webm','flv','wmv','m4v'].includes(ext)) {
    return 'videos';
  }
  if (/^audio\//.test(mimeType) || ['mp3','wav','flac','aac','ogg','m4a','wma'].includes(ext)) {
    return 'audio';
  }
  if (['zip','rar','7z','tar','gz','bz2','xz','tar.gz'].includes(ext) || 
      /\/(zip|x-rar|x-7z|x-tar|gzip)/.test(mimeType)) {
    return 'archives';
  }
  if (['pdf','doc','docx','txt','rtf','odt','ppt','pptx','xls','xlsx','csv','md'].includes(ext) ||
      /\/(pdf|msword|vnd.openxmlformats|vnd.ms|plain|rtf)/.test(mimeType)) {
    return 'documents';
  }
  return 'other';
};

module.exports = mongoose.model('File', fileSchema);
