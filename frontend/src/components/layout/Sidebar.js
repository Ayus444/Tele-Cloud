import React from 'react';
import { motion } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import { formatFileSize, getStoragePercentage, getStorageColor } from '../utils/helpers';

const NAV_ITEMS = [
  { id: 'all', icon: '🏠', label: 'All Files' },
  { id: 'images', icon: '🖼️', label: 'Images', color: '#f59e0b' },
  { id: 'videos', icon: '🎬', label: 'Videos', color: '#ef4444' },
  { id: 'documents', icon: '📄', label: 'Documents', color: '#3b82f6' },
  { id: 'audio', icon: '🎵', label: 'Audio', color: '#10b981' },
  { id: 'archives', icon: '📦', label: 'Archives', color: '#f97316' },
  { id: 'other', icon: '📎', label: 'Other', color: '#6b7280' },
  { id: 'trash', icon: '🗑️', label: 'Trash', separator: true },
];

const Sidebar = ({ activeCategory, onCategoryChange, stats, collapsed, onToggle }) => {
  const { user } = useAuth();

  const storageUsed = user?.storageUsed || 0;
  const storageLimit = user?.storageLimit || 15 * 1024 * 1024 * 1024;
  const storagePercent = getStoragePercentage(storageUsed, storageLimit);
  const storageColor = getStorageColor(storagePercent);

  return (
    <motion.aside
      initial={false}
      animate={{ width: collapsed ? 68 : 'var(--sidebar-width)' }}
      transition={{ duration: 0.3, ease: [0.4, 0, 0.2, 1] }}
      style={styles.sidebar}
    >
      {/* Logo */}
      <div style={styles.logoArea}>
        <div style={styles.logoIcon}>☁️</div>
        {!collapsed && (
          <motion.span
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            style={styles.logoText}
          >
            TeleCloud
          </motion.span>
        )}
      </div>

      {/* Nav */}
      <nav style={styles.nav}>
        {NAV_ITEMS.map((item, i) => (
          <React.Fragment key={item.id}>
            {item.separator && <div style={styles.divider} />}
            <motion.button
              onClick={() => onCategoryChange(item.id)}
              style={{
                ...styles.navItem,
                ...(activeCategory === item.id ? styles.navItemActive : {})
              }}
              whileHover={{ x: 2 }}
              whileTap={{ scale: 0.98 }}
              title={collapsed ? item.label : undefined}
            >
              <span style={styles.navIcon}>{item.icon}</span>
              {!collapsed && (
                <motion.span
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  style={styles.navLabel}
                >
                  {item.label}
                </motion.span>
              )}
              {!collapsed && stats?.categories?.[item.id] && (
                <span style={styles.navCount}>
                  {stats.categories[item.id].count}
                </span>
              )}
              {activeCategory === item.id && (
                <motion.div
                  layoutId="activeNav"
                  style={styles.activeIndicator}
                />
              )}
            </motion.button>
          </React.Fragment>
        ))}
      </nav>

      {/* Storage */}
      {!collapsed && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          style={styles.storageBox}
        >
          <div style={styles.storageHeader}>
            <span style={styles.storageLabel}>Storage</span>
            <span style={styles.storagePercent}>{storagePercent.toFixed(0)}%</span>
          </div>
          <div style={styles.storageBar}>
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${storagePercent}%` }}
              transition={{ duration: 1, ease: 'easeOut' }}
              style={{ ...styles.storageFill, background: storageColor }}
            />
          </div>
          <div style={styles.storageText}>
            {formatFileSize(storageUsed)} of {formatFileSize(storageLimit)}
          </div>
        </motion.div>
      )}

      {/* Collapse toggle */}
      <button onClick={onToggle} style={styles.collapseBtn} title={collapsed ? 'Expand' : 'Collapse'}>
        <span style={{ transform: collapsed ? 'rotate(180deg)' : 'none', display: 'inline-block', transition: 'transform 0.3s' }}>
          ◀
        </span>
      </button>
    </motion.aside>
  );
};

const styles = {
  sidebar: {
    height: '100vh',
    background: 'var(--glass-bg)',
    backdropFilter: 'blur(20px)',
    WebkitBackdropFilter: 'blur(20px)',
    borderRight: '1px solid var(--border-color)',
    display: 'flex',
    flexDirection: 'column',
    padding: '0 8px',
    overflow: 'hidden',
    flexShrink: 0,
    position: 'sticky',
    top: 0,
  },
  logoArea: {
    display: 'flex',
    alignItems: 'center',
    gap: 12,
    padding: '20px 12px 16px',
    borderBottom: '1px solid var(--border-color)',
    marginBottom: 8,
  },
  logoIcon: { fontSize: 24, flexShrink: 0 },
  logoText: {
    fontFamily: 'Syne, sans-serif',
    fontWeight: 700,
    fontSize: 18,
    color: 'var(--text-primary)',
    whiteSpace: 'nowrap',
  },
  nav: { flex: 1, display: 'flex', flexDirection: 'column', gap: 2, overflowY: 'auto', padding: '4px 0' },
  navItem: {
    display: 'flex',
    alignItems: 'center',
    gap: 10,
    padding: '10px 12px',
    borderRadius: 10,
    background: 'none',
    border: 'none',
    cursor: 'pointer',
    color: 'var(--text-secondary)',
    width: '100%',
    textAlign: 'left',
    fontSize: 14,
    fontFamily: 'DM Sans, sans-serif',
    fontWeight: 500,
    position: 'relative',
    transition: 'all 0.15s',
    whiteSpace: 'nowrap',
  },
  navItemActive: {
    background: 'rgba(99, 102, 241, 0.12)',
    color: 'var(--text-primary)',
  },
  navIcon: { fontSize: 16, flexShrink: 0, width: 20, textAlign: 'center' },
  navLabel: { flex: 1 },
  navCount: {
    fontSize: 11, fontWeight: 600,
    color: 'var(--text-tertiary)',
    background: 'rgba(255,255,255,0.06)',
    padding: '2px 7px',
    borderRadius: 20,
    marginLeft: 'auto',
  },
  activeIndicator: {
    position: 'absolute',
    left: 0, top: '50%',
    transform: 'translateY(-50%)',
    width: 3, height: '60%',
    background: 'linear-gradient(180deg, var(--accent-primary), var(--accent-secondary))',
    borderRadius: '0 4px 4px 0',
  },
  divider: { height: 1, background: 'var(--border-color)', margin: '8px 4px' },
  storageBox: {
    margin: '8px 4px 8px',
    padding: '14px',
    background: 'rgba(255,255,255,0.04)',
    borderRadius: 12,
    border: '1px solid var(--border-color)',
  },
  storageHeader: {
    display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8,
  },
  storageLabel: { fontSize: 12, fontWeight: 600, color: 'var(--text-secondary)' },
  storagePercent: { fontSize: 11, color: 'var(--text-tertiary)' },
  storageBar: {
    height: 4, background: 'rgba(255,255,255,0.08)',
    borderRadius: 4, overflow: 'hidden', marginBottom: 6,
  },
  storageFill: { height: '100%', borderRadius: 4, transition: 'width 0.6s ease' },
  storageText: { fontSize: 11, color: 'var(--text-tertiary)' },
  collapseBtn: {
    margin: '8px auto',
    padding: '8px',
    background: 'none',
    border: '1px solid var(--border-color)',
    borderRadius: 8,
    cursor: 'pointer',
    color: 'var(--text-tertiary)',
    fontSize: 10,
    display: 'block',
    width: '80%',
    textAlign: 'center',
  },
};

export default Sidebar;
