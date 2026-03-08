import React, { useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useDropzone } from 'react-dropzone';
import { filesAPI } from '../../utils/api';
import { formatFileSize } from '../../utils/helpers';
import toast from 'react-hot-toast';

const UploadModal = ({ onClose, onUploadComplete }) => {
  const [uploads, setUploads] = useState([]);
  const [isDragging, setIsDragging] = useState(false);

  const processFile = useCallback(async (file) => {
    const id = Math.random().toString(36).slice(2);
    
    setUploads(prev => [...prev, {
      id, name: file.name, size: file.size,
      progress: 0, status: 'uploading'
    }]);

    const formData = new FormData();
    formData.append('file', file);

    try {
      await filesAPI.upload(formData, (progress) => {
        setUploads(prev => prev.map(u =>
          u.id === id ? { ...u, progress } : u
        ));
      });

      setUploads(prev => prev.map(u =>
        u.id === id ? { ...u, progress: 100, status: 'done' } : u
      ));
      
      onUploadComplete?.();
    } catch (err) {
      setUploads(prev => prev.map(u =>
        u.id === id ? { ...u, status: 'error', error: err.response?.data?.error || 'Upload failed' } : u
      ));
    }
  }, [onUploadComplete]);

  const onDrop = useCallback((acceptedFiles) => {
    acceptedFiles.forEach(processFile);
  }, [processFile]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    onDragEnter: () => setIsDragging(true),
    onDragLeave: () => setIsDragging(false),
  });

  const allDone = uploads.length > 0 && uploads.every(u => u.status === 'done' || u.status === 'error');
  const activeUploads = uploads.filter(u => u.status === 'uploading').length;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      style={styles.overlay}
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <motion.div
        initial={{ scale: 0.92, opacity: 0, y: 20 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        exit={{ scale: 0.92, opacity: 0, y: 20 }}
        style={styles.modal}
      >
        {/* Header */}
        <div style={styles.header}>
          <h2 style={styles.title}>Upload Files</h2>
          <button onClick={onClose} style={styles.closeBtn}>✕</button>
        </div>

        {/* Dropzone */}
        <div
          {...getRootProps()}
          style={{
            ...styles.dropzone,
            ...(isDragActive ? styles.dropzoneActive : {})
          }}
        >
          <input {...getInputProps()} />
          
          <AnimatePresence mode="wait">
            {isDragActive ? (
              <motion.div key="drag" initial={{ scale: 0.9 }} animate={{ scale: 1 }} style={styles.dropContent}>
                <div style={{ fontSize: 48 }}>📂</div>
                <p style={styles.dropTitle}>Drop files here!</p>
              </motion.div>
            ) : (
              <motion.div key="idle" style={styles.dropContent}>
                <motion.div
                  animate={{ y: [0, -8, 0] }}
                  transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
                  style={{ fontSize: 52 }}
                >
                  ☁️
                </motion.div>
                <p style={styles.dropTitle}>Drag & drop files here</p>
                <p style={styles.dropSub}>or click to browse</p>
                <div style={styles.dropHint}>
                  Supports all file types up to 2GB
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Upload list */}
        {uploads.length > 0 && (
          <div style={styles.uploadList}>
            <div style={styles.listHeader}>
              <span style={styles.listTitle}>
                {activeUploads > 0 ? `Uploading ${activeUploads} file${activeUploads !== 1 ? 's' : ''}...` : 'Upload Complete'}
              </span>
            </div>
            
            <div style={styles.listItems}>
              {uploads.map(upload => (
                <motion.div
                  key={upload.id}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  style={styles.uploadItem}
                >
                  <div style={styles.uploadIcon}>
                    {upload.status === 'done' ? '✅' : upload.status === 'error' ? '❌' : '⬆️'}
                  </div>
                  <div style={styles.uploadInfo}>
                    <div style={styles.uploadName}>{upload.name}</div>
                    <div style={styles.uploadMeta}>
                      {upload.status === 'error' ? (
                        <span style={{ color: '#ef4444' }}>{upload.error}</span>
                      ) : upload.status === 'done' ? (
                        <span style={{ color: '#10b981' }}>Uploaded successfully</span>
                      ) : (
                        <span>{formatFileSize(upload.size)} · {upload.progress}%</span>
                      )}
                    </div>
                    {upload.status === 'uploading' && (
                      <div style={styles.progressBar}>
                        <motion.div
                          style={styles.progressFill}
                          animate={{ width: `${upload.progress}%` }}
                          transition={{ duration: 0.3 }}
                        />
                      </div>
                    )}
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        )}

        {/* Footer */}
        <div style={styles.footer}>
          {allDone ? (
            <button onClick={onClose} style={styles.doneBtn}>
              Done ✓
            </button>
          ) : (
            <button onClick={onClose} style={styles.cancelBtn}>
              {activeUploads > 0 ? 'Upload in background' : 'Close'}
            </button>
          )}
        </div>
      </motion.div>
    </motion.div>
  );
};

const styles = {
  overlay: {
    position: 'fixed', inset: 0, zIndex: 1000,
    background: 'rgba(0,0,0,0.7)',
    backdropFilter: 'blur(8px)',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    padding: 20,
  },
  modal: {
    background: 'var(--bg-secondary)',
    border: '1px solid var(--border-color)',
    borderRadius: 20,
    width: '100%', maxWidth: 520,
    boxShadow: '0 30px 80px rgba(0,0,0,0.5)',
    overflow: 'hidden',
  },
  header: {
    display: 'flex', alignItems: 'center', justifyContent: 'space-between',
    padding: '20px 24px',
    borderBottom: '1px solid var(--border-color)',
  },
  title: {
    fontFamily: 'Syne, sans-serif', fontWeight: 700,
    fontSize: 18, color: 'var(--text-primary)',
  },
  closeBtn: {
    background: 'none', border: 'none', color: 'var(--text-tertiary)',
    cursor: 'pointer', fontSize: 16, padding: 4,
  },
  dropzone: {
    margin: 20,
    border: '2px dashed var(--border-color)',
    borderRadius: 16, padding: 40,
    cursor: 'pointer', transition: 'all 0.2s',
    background: 'rgba(255,255,255,0.02)',
  },
  dropzoneActive: {
    border: '2px dashed var(--accent-primary)',
    background: 'rgba(99,102,241,0.08)',
    transform: 'scale(1.01)',
  },
  dropContent: {
    display: 'flex', flexDirection: 'column',
    alignItems: 'center', gap: 8, textAlign: 'center',
  },
  dropTitle: {
    fontFamily: 'Syne, sans-serif', fontWeight: 600,
    fontSize: 18, color: 'var(--text-primary)',
  },
  dropSub: { fontSize: 14, color: 'var(--text-secondary)' },
  dropHint: {
    marginTop: 8, padding: '6px 16px',
    background: 'rgba(255,255,255,0.04)',
    border: '1px solid var(--border-color)',
    borderRadius: 20, fontSize: 12, color: 'var(--text-tertiary)',
  },
  uploadList: {
    margin: '0 20px 20px',
    background: 'rgba(255,255,255,0.03)',
    borderRadius: 12,
    border: '1px solid var(--border-color)',
    overflow: 'hidden',
  },
  listHeader: {
    padding: '12px 16px',
    borderBottom: '1px solid var(--border-color)',
  },
  listTitle: { fontSize: 13, fontWeight: 600, color: 'var(--text-secondary)' },
  listItems: { maxHeight: 240, overflowY: 'auto' },
  uploadItem: {
    display: 'flex', gap: 12,
    padding: '12px 16px',
    borderBottom: '1px solid rgba(255,255,255,0.04)',
  },
  uploadIcon: { fontSize: 20, flexShrink: 0, marginTop: 2 },
  uploadInfo: { flex: 1, minWidth: 0 },
  uploadName: {
    fontSize: 13, fontWeight: 500, color: 'var(--text-primary)',
    overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
  },
  uploadMeta: { fontSize: 12, color: 'var(--text-tertiary)', marginTop: 2 },
  progressBar: {
    height: 3, background: 'rgba(255,255,255,0.08)',
    borderRadius: 2, overflow: 'hidden', marginTop: 6,
  },
  progressFill: {
    height: '100%', width: '0%',
    background: 'linear-gradient(90deg, var(--accent-primary), var(--accent-secondary))',
    borderRadius: 2,
  },
  footer: {
    padding: '16px 20px',
    borderTop: '1px solid var(--border-color)',
    display: 'flex', justifyContent: 'flex-end',
  },
  doneBtn: {
    padding: '10px 24px',
    background: 'linear-gradient(135deg, var(--accent-primary), var(--accent-secondary))',
    border: 'none', borderRadius: 10,
    color: '#fff', fontSize: 14, fontWeight: 600,
    fontFamily: 'DM Sans, sans-serif', cursor: 'pointer',
  },
  cancelBtn: {
    padding: '10px 24px',
    background: 'rgba(255,255,255,0.06)',
    border: '1px solid var(--border-color)',
    borderRadius: 10, color: 'var(--text-secondary)',
    fontSize: 14, fontFamily: 'DM Sans, sans-serif', cursor: 'pointer',
  },
};

export default UploadModal;
