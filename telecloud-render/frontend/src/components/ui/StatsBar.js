import React from 'react';
import { motion } from 'framer-motion';
import { formatFileSize, getCategoryConfig, getStoragePercentage, getStorageColor } from '../../utils/helpers';

const CATEGORIES = ['images', 'videos', 'documents', 'audio', 'archives', 'other'];

const StatsBar = ({ stats, onCategoryClick }) => {
  if (!stats) return null;

  const storagePercent = getStoragePercentage(stats.storageUsed, stats.storageLimit);
  const storageColor = getStorageColor(storagePercent);

  return (
    <div style={styles.wrap}>
      {/* Storage overview */}
      <div style={styles.storageCard}>
        <div style={styles.storageTop}>
          <div>
            <div style={styles.storageTitle}>Storage Used</div>
            <div style={styles.storageNumbers}>
              <span style={styles.storageUsed}>{formatFileSize(stats.storageUsed)}</span>
              <span style={styles.storageOf}> of {formatFileSize(stats.storageLimit)}</span>
            </div>
          </div>
          <div style={{ ...styles.storagePercBadge, background: storageColor + '22', color: storageColor }}>
            {storagePercent.toFixed(1)}%
          </div>
        </div>
        <div style={styles.storageBarWrap}>
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${storagePercent}%` }}
            transition={{ duration: 1.2, ease: 'easeOut', delay: 0.2 }}
            style={{ ...styles.storageFill, background: storageColor }}
          />
        </div>
      </div>

      {/* Category stats */}
      <div style={styles.categories}>
        {CATEGORIES.map((cat, i) => {
          const cfg = getCategoryConfig(cat);
          const data = stats.categories?.[cat] || { count: 0, size: 0 };
          return (
            <motion.button
              key={cat}
              onClick={() => onCategoryClick(cat)}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
              style={styles.catCard}
              whileHover={{ y: -2, scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
            >
              <div style={{ ...styles.catIcon, background: cfg.bg, color: cfg.color }}>
                {cfg.icon}
              </div>
              <div style={styles.catLabel}>{cfg.label}</div>
              <div style={styles.catCount}>{data.count} files</div>
              <div style={styles.catSize}>{formatFileSize(data.size)}</div>
            </motion.button>
          );
        })}
      </div>
    </div>
  );
};

const styles = {
  wrap: {
    display: 'flex', gap: 16,
    padding: '20px 24px',
    borderBottom: '1px solid var(--border-color)',
    overflowX: 'auto',
    flexShrink: 0,
  },
  storageCard: {
    background: 'var(--bg-card)',
    border: '1px solid var(--border-color)',
    borderRadius: 14, padding: '16px 20px',
    minWidth: 220, flexShrink: 0,
  },
  storageTop: {
    display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start',
    marginBottom: 12,
  },
  storageTitle: { fontSize: 11, color: 'var(--text-tertiary)', fontWeight: 600, letterSpacing: '0.5px', textTransform: 'uppercase' },
  storageNumbers: { marginTop: 4 },
  storageUsed: { fontSize: 20, fontWeight: 700, fontFamily: 'Syne, sans-serif', color: 'var(--text-primary)' },
  storageOf: { fontSize: 12, color: 'var(--text-tertiary)' },
  storagePercBadge: {
    padding: '3px 10px', borderRadius: 20,
    fontSize: 12, fontWeight: 700,
  },
  storageBarWrap: {
    height: 6, background: 'rgba(255,255,255,0.06)',
    borderRadius: 3, overflow: 'hidden',
  },
  storageFill: { height: '100%', borderRadius: 3 },
  categories: { display: 'flex', gap: 10 },
  catCard: {
    background: 'var(--bg-card)',
    border: '1px solid var(--border-color)',
    borderRadius: 14, padding: '14px 18px',
    cursor: 'pointer', textAlign: 'left',
    transition: 'all 0.2s', minWidth: 120,
    fontFamily: 'DM Sans, sans-serif',
  },
  catIcon: {
    width: 36, height: 36, borderRadius: 10,
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    fontSize: 18, marginBottom: 10,
  },
  catLabel: { fontSize: 13, fontWeight: 600, color: 'var(--text-primary)', marginBottom: 2 },
  catCount: { fontSize: 11, color: 'var(--text-tertiary)' },
  catSize: { fontSize: 11, color: 'var(--text-secondary)', marginTop: 2 },
};

export default StatsBar;
