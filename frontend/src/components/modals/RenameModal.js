import React, { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { filesAPI } from '../../utils/api';
import toast from 'react-hot-toast';

const RenameModal = ({ file, onClose, onRenamed }) => {
  const [name, setName] = useState(file?.fileName || '');
  const [loading, setLoading] = useState(false);
  const inputRef = useRef(null);

  useEffect(() => {
    // Select filename without extension
    if (inputRef.current) {
      inputRef.current.focus();
      const dotIndex = name.lastIndexOf('.');
      if (dotIndex > 0) {
        inputRef.current.setSelectionRange(0, dotIndex);
      } else {
        inputRef.current.select();
      }
    }
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name.trim() || name === file.fileName) {
      onClose();
      return;
    }
    setLoading(true);
    try {
      await filesAPI.rename(file.id, name.trim());
      toast.success('File renamed');
      onRenamed(file.id, name.trim());
      onClose();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Rename failed');
    } finally {
      setLoading(false);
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
        initial={{ scale: 0.92, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.92, opacity: 0 }}
        style={styles.modal}
      >
        <h3 style={styles.title}>Rename File</h3>
        <form onSubmit={handleSubmit} style={styles.form}>
          <input
            ref={inputRef}
            value={name}
            onChange={e => setName(e.target.value)}
            style={styles.input}
            placeholder="File name"
            disabled={loading}
          />
          <div style={styles.actions}>
            <button type="button" onClick={onClose} style={styles.cancelBtn} disabled={loading}>
              Cancel
            </button>
            <button type="submit" style={styles.saveBtn} disabled={loading || !name.trim()}>
              {loading ? 'Saving...' : 'Rename'}
            </button>
          </div>
        </form>
      </motion.div>
    </motion.div>
  );
};

const styles = {
  overlay: {
    position: 'fixed', inset: 0, zIndex: 1010,
    background: 'rgba(0,0,0,0.7)',
    backdropFilter: 'blur(8px)',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
  },
  modal: {
    background: 'var(--bg-secondary)',
    border: '1px solid var(--border-color)',
    borderRadius: 16, padding: 24,
    width: 360,
    boxShadow: '0 20px 60px rgba(0,0,0,0.4)',
  },
  title: {
    fontFamily: 'Syne, sans-serif', fontWeight: 700,
    fontSize: 16, color: 'var(--text-primary)', marginBottom: 16,
  },
  form: { display: 'flex', flexDirection: 'column', gap: 16 },
  input: {
    padding: '11px 14px',
    background: 'rgba(255,255,255,0.06)',
    border: '1px solid var(--border-color)',
    borderRadius: 10, color: 'var(--text-primary)',
    fontSize: 14, fontFamily: 'DM Sans, sans-serif',
    outline: 'none',
  },
  actions: { display: 'flex', gap: 10, justifyContent: 'flex-end' },
  cancelBtn: {
    padding: '9px 18px',
    background: 'rgba(255,255,255,0.06)',
    border: '1px solid var(--border-color)',
    borderRadius: 9, color: 'var(--text-secondary)',
    fontSize: 14, fontFamily: 'DM Sans, sans-serif', cursor: 'pointer',
  },
  saveBtn: {
    padding: '9px 18px',
    background: 'linear-gradient(135deg, var(--accent-primary), var(--accent-secondary))',
    border: 'none', borderRadius: 9,
    color: '#fff', fontSize: 14, fontWeight: 600,
    fontFamily: 'DM Sans, sans-serif', cursor: 'pointer',
  },
};

export default RenameModal;
