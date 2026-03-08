import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { filesAPI } from '../../utils/api';
import { formatFileSize, formatDate, isPreviewable } from '../../utils/helpers';
import toast from 'react-hot-toast';

const PreviewModal = ({ file, onClose }) => {
  const [downloading, setDownloading] = useState(false);
  const previewType = isPreviewable(file.category, file.mimeType);
  const previewUrl = `${filesAPI.getPreviewUrl(file.id)}?token=${localStorage.getItem('tc_token')}`;

  const handleDownload = async () => {
    setDownloading(true);
    try {
      await filesAPI.download(file.id, file.fileName);
      toast.success('Download started');
    } catch {
      toast.error('Download failed');
    } finally {
      setDownloading(false);
    }
  };

  const renderPreview = () => {
    // Build authenticated URL
    const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';
    const token = localStorage.getItem('tc_token');
    const url = `${API_URL}/files/preview/${file.id}`;

    switch (previewType) {
      case 'image':
        return (
          <div style={styles.imageWrap}>
            <img
              src={url}
              alt={file.fileName}
              style={styles.previewImage}
              onError={e => { e.target.alt = 'Preview unavailable'; }}
            />
          </div>
        );
      case 'video':
        return (
          <div style={styles.videoWrap}>
            <video
              controls
              autoPlay
              style={styles.video}
            >
              <source src={url} type={file.mimeType} />
              Your browser does not support video playback.
            </video>
          </div>
        );
      case 'audio':
        return (
          <div style={styles.audioWrap}>
            <div style={styles.audioIcon}>🎵</div>
            <p style={styles.audioName}>{file.fileName}</p>
            <audio controls autoPlay style={styles.audio}>
              <source src={url} type={file.mimeType} />
            </audio>
          </div>
        );
      case 'pdf':
        return (
          <iframe
            src={url}
            style={styles.iframe}
            title={file.fileName}
          />
        );
      default:
        return (
          <div style={styles.noPreview}>
            <div style={{ fontSize: 60 }}>📎</div>
            <p style={styles.noPreviewText}>Preview not available for this file type</p>
          </div>
        );
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      style={styles.overlay}
      onClick={e => e.target === e.currentTarget && onClose()}
    >
      <motion.div
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.9, opacity: 0 }}
        style={styles.modal}
      >
        {/* Header */}
        <div style={styles.header}>
          <div style={styles.fileInfo}>
            <h3 style={styles.fileName}>{file.fileName}</h3>
            <span style={styles.fileMeta}>{formatFileSize(file.fileSize)} · {formatDate(file.uploadDate)}</span>
          </div>
          <div style={styles.headerActions}>
            <motion.button
              onClick={handleDownload}
              disabled={downloading}
              style={styles.downloadBtn}
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
            >
              {downloading ? '⏳ Downloading...' : '⬇ Download'}
            </motion.button>
            <button onClick={onClose} style={styles.closeBtn}>✕</button>
          </div>
        </div>

        {/* Preview content */}
        <div style={styles.content}>
          {renderPreview()}
        </div>
      </motion.div>
    </motion.div>
  );
};

const styles = {
  overlay: {
    position: 'fixed', inset: 0, zIndex: 1000,
    background: 'rgba(0,0,0,0.85)',
    backdropFilter: 'blur(12px)',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    padding: 20,
  },
  modal: {
    background: 'var(--bg-secondary)',
    border: '1px solid var(--border-color)',
    borderRadius: 20,
    width: '100%', maxWidth: 900,
    maxHeight: '90vh',
    display: 'flex', flexDirection: 'column',
    overflow: 'hidden',
    boxShadow: '0 30px 80px rgba(0,0,0,0.6)',
  },
  header: {
    display: 'flex', alignItems: 'center', justifyContent: 'space-between',
    padding: '16px 20px',
    borderBottom: '1px solid var(--border-color)',
    gap: 16,
  },
  fileInfo: { minWidth: 0, flex: 1 },
  fileName: {
    fontFamily: 'Syne, sans-serif', fontWeight: 600,
    fontSize: 16, color: 'var(--text-primary)',
    overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
  },
  fileMeta: { fontSize: 12, color: 'var(--text-tertiary)' },
  headerActions: { display: 'flex', alignItems: 'center', gap: 10, flexShrink: 0 },
  downloadBtn: {
    padding: '8px 16px',
    background: 'linear-gradient(135deg, var(--accent-primary), var(--accent-secondary))',
    border: 'none', borderRadius: 9,
    color: '#fff', fontSize: 13, fontWeight: 600,
    fontFamily: 'DM Sans, sans-serif', cursor: 'pointer',
  },
  closeBtn: {
    width: 32, height: 32,
    background: 'rgba(255,255,255,0.06)',
    border: '1px solid var(--border-color)',
    borderRadius: 8, cursor: 'pointer',
    color: 'var(--text-secondary)', fontSize: 14,
    display: 'flex', alignItems: 'center', justifyContent: 'center',
  },
  content: { flex: 1, overflow: 'auto', minHeight: 0 },
  imageWrap: {
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    minHeight: 400, padding: 20, background: 'rgba(0,0,0,0.2)',
  },
  previewImage: {
    maxWidth: '100%', maxHeight: '70vh',
    objectFit: 'contain', borderRadius: 8,
  },
  videoWrap: { background: '#000' },
  video: { width: '100%', maxHeight: '70vh', display: 'block' },
  audioWrap: {
    display: 'flex', flexDirection: 'column', alignItems: 'center',
    justifyContent: 'center', gap: 20, padding: 60,
    background: 'rgba(16,185,129,0.05)',
  },
  audioIcon: { fontSize: 64 },
  audioName: {
    fontSize: 16, fontWeight: 500, color: 'var(--text-primary)', textAlign: 'center',
  },
  audio: { width: '100%', maxWidth: 400 },
  iframe: { width: '100%', height: '70vh', border: 'none', background: '#fff' },
  noPreview: {
    display: 'flex', flexDirection: 'column', alignItems: 'center',
    justifyContent: 'center', gap: 16, padding: 60,
  },
  noPreviewText: { fontSize: 16, color: 'var(--text-secondary)' },
};

export default PreviewModal;
