import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';

const TopBar = ({ onSearch, onUpload, viewMode, onViewModeChange }) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [showUserMenu, setShowUserMenu] = useState(false);
  const menuRef = useRef(null);
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();

  useEffect(() => {
    const handler = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setShowUserMenu(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const handleSearch = (e) => {
    setSearchQuery(e.target.value);
    onSearch(e.target.value);
  };

  const initials = user?.username?.slice(0, 2).toUpperCase() || 'TC';

  return (
    <header style={styles.topbar}>
      {/* Search */}
      <div style={styles.searchWrap}>
        <span style={styles.searchIcon}>🔍</span>
        <input
          type="text"
          placeholder="Search files by name, type, extension..."
          value={searchQuery}
          onChange={handleSearch}
          style={styles.searchInput}
        />
        {searchQuery && (
          <button onClick={() => { setSearchQuery(''); onSearch(''); }} style={styles.clearBtn}>
            ✕
          </button>
        )}
      </div>

      {/* Actions */}
      <div style={styles.actions}>
        {/* View toggle */}
        <div style={styles.viewToggle}>
          <button
            onClick={() => onViewModeChange('grid')}
            style={{ ...styles.viewBtn, ...(viewMode === 'grid' ? styles.viewBtnActive : {}) }}
            title="Grid view"
          >⊞</button>
          <button
            onClick={() => onViewModeChange('list')}
            style={{ ...styles.viewBtn, ...(viewMode === 'list' ? styles.viewBtnActive : {}) }}
            title="List view"
          >☰</button>
        </div>

        {/* Theme toggle */}
        <button onClick={toggleTheme} style={styles.iconBtn} title="Toggle theme">
          {theme === 'dark' ? '☀️' : '🌙'}
        </button>

        {/* Upload button */}
        <motion.button
          onClick={onUpload}
          style={styles.uploadBtn}
          whileHover={{ scale: 1.03 }}
          whileTap={{ scale: 0.97 }}
        >
          <span>+</span>
          <span>Upload</span>
        </motion.button>

        {/* User menu */}
        <div ref={menuRef} style={styles.userArea}>
          <button onClick={() => setShowUserMenu(!showUserMenu)} style={styles.avatar}>
            {initials}
          </button>

          <AnimatePresence>
            {showUserMenu && (
              <motion.div
                initial={{ opacity: 0, y: -10, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -10, scale: 0.95 }}
                style={styles.userMenu}
              >
                <div style={styles.userInfo}>
                  <div style={styles.userAvatar}>{initials}</div>
                  <div>
                    <div style={styles.userName}>{user?.username}</div>
                    <div style={styles.userEmail}>{user?.email}</div>
                  </div>
                </div>
                <div style={styles.menuDivider} />
                <button onClick={logout} style={styles.menuItem}>
                  <span>🚪</span> Sign Out
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </header>
  );
};

const styles = {
  topbar: {
    height: 'var(--topbar-height)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '0 24px',
    background: 'var(--glass-bg)',
    backdropFilter: 'blur(20px)',
    WebkitBackdropFilter: 'blur(20px)',
    borderBottom: '1px solid var(--border-color)',
    gap: 16,
    position: 'sticky',
    top: 0,
    zIndex: 100,
  },
  searchWrap: {
    flex: 1,
    maxWidth: 480,
    position: 'relative',
    display: 'flex',
    alignItems: 'center',
  },
  searchIcon: {
    position: 'absolute', left: 12, fontSize: 14, pointerEvents: 'none',
  },
  searchInput: {
    width: '100%',
    padding: '9px 36px',
    background: 'rgba(255,255,255,0.05)',
    border: '1px solid var(--border-color)',
    borderRadius: 10,
    color: 'var(--text-primary)',
    fontSize: 14,
    fontFamily: 'DM Sans, sans-serif',
    outline: 'none',
    transition: 'border-color 0.2s, background 0.2s',
  },
  clearBtn: {
    position: 'absolute', right: 10,
    background: 'none', border: 'none',
    color: 'var(--text-tertiary)', cursor: 'pointer', fontSize: 12,
  },
  actions: { display: 'flex', alignItems: 'center', gap: 10 },
  viewToggle: {
    display: 'flex',
    background: 'rgba(255,255,255,0.05)',
    border: '1px solid var(--border-color)',
    borderRadius: 8,
    overflow: 'hidden',
  },
  viewBtn: {
    padding: '6px 10px',
    background: 'none', border: 'none',
    color: 'var(--text-secondary)', cursor: 'pointer', fontSize: 14,
    transition: 'all 0.15s',
  },
  viewBtnActive: {
    background: 'rgba(99,102,241,0.2)',
    color: 'var(--accent-tertiary)',
  },
  iconBtn: {
    padding: '8px 10px',
    background: 'rgba(255,255,255,0.05)',
    border: '1px solid var(--border-color)',
    borderRadius: 8,
    cursor: 'pointer', fontSize: 16,
  },
  uploadBtn: {
    display: 'flex', alignItems: 'center', gap: 6,
    padding: '8px 18px',
    background: 'linear-gradient(135deg, var(--accent-primary), var(--accent-secondary))',
    border: 'none', borderRadius: 10,
    color: '#fff', fontSize: 14, fontWeight: 600,
    fontFamily: 'DM Sans, sans-serif', cursor: 'pointer',
    boxShadow: '0 4px 12px rgba(99,102,241,0.35)',
  },
  userArea: { position: 'relative' },
  avatar: {
    width: 36, height: 36,
    background: 'linear-gradient(135deg, var(--accent-primary), var(--accent-secondary))',
    border: 'none', borderRadius: '50%',
    color: '#fff', fontSize: 12, fontWeight: 700,
    cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center',
    fontFamily: 'DM Sans, sans-serif',
  },
  userMenu: {
    position: 'absolute', right: 0, top: '110%',
    background: 'var(--bg-secondary)',
    backdropFilter: 'blur(20px)',
    border: '1px solid var(--border-color)',
    borderRadius: 14,
    padding: 8,
    minWidth: 220,
    boxShadow: '0 20px 60px rgba(0,0,0,0.4)',
    zIndex: 200,
  },
  userInfo: { display: 'flex', alignItems: 'center', gap: 10, padding: '8px 10px' },
  userAvatar: {
    width: 38, height: 38,
    background: 'linear-gradient(135deg, var(--accent-primary), var(--accent-secondary))',
    borderRadius: '50%', color: '#fff', fontSize: 13, fontWeight: 700,
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    flexShrink: 0,
  },
  userName: { fontSize: 14, fontWeight: 600, color: 'var(--text-primary)' },
  userEmail: { fontSize: 12, color: 'var(--text-tertiary)' },
  menuDivider: { height: 1, background: 'var(--border-color)', margin: '6px 0' },
  menuItem: {
    display: 'flex', alignItems: 'center', gap: 8,
    width: '100%', padding: '9px 12px',
    background: 'none', border: 'none', borderRadius: 8,
    color: 'var(--text-secondary)', cursor: 'pointer',
    fontSize: 14, fontFamily: 'DM Sans, sans-serif',
    transition: 'all 0.15s',
    textAlign: 'left',
  },
};

export default TopBar;
