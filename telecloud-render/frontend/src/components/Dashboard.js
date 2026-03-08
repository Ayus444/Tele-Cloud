import React, { useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { filesAPI } from '../utils/api';
import { getCategoryConfig } from '../utils/helpers';
import Sidebar from './layout/Sidebar';
import TopBar from './layout/TopBar';
import FileCard from './ui/FileCard';
import StatsBar from './ui/StatsBar';
import UploadModal from './modals/UploadModal';
import PreviewModal from './modals/PreviewModal';
import RenameModal from './modals/RenameModal';
import toast from 'react-hot-toast';

const SKELETON_COUNT = 12;

const Dashboard = () => {
  const [files, setFiles] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeCategory, setActiveCategory] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState('grid');
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({});
  const [selected, setSelected] = useState(new Set());
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  // Modals
  const [showUpload, setShowUpload] = useState(false);
  const [previewFile, setPreviewFile] = useState(null);
  const [renameFile, setRenameFile] = useState(null);

  const searchTimeout = useRef(null);

  const fetchFiles = useCallback(async (reset = false) => {
    const currentPage = reset ? 1 : page;
    if (reset) setPage(1);

    setLoading(true);
    try {
      const params = {
        page: currentPage,
        limit: 48,
        trash: activeCategory === 'trash',
        ...(activeCategory !== 'all' && activeCategory !== 'trash' ? { category: activeCategory } : {}),
        ...(searchQuery ? { search: searchQuery } : {})
      };

      const { data } = await filesAPI.list(params);
      setFiles(reset ? data.files : (prev => [...prev, ...data.files]));
      setPagination(data.pagination);
    } catch {
      toast.error('Failed to load files');
    } finally {
      setLoading(false);
    }
  }, [activeCategory, searchQuery, page]);

  const fetchStats = useCallback(async () => {
    try {
      const { data } = await filesAPI.stats();
      setStats(data);
    } catch {}
  }, []);

  useEffect(() => {
    fetchFiles(true);
    fetchStats();
  }, [activeCategory]);

  // Search with debounce
  const handleSearch = useCallback((query) => {
    setSearchQuery(query);
    clearTimeout(searchTimeout.current);
    searchTimeout.current = setTimeout(() => {
      fetchFiles(true);
    }, 350);
  }, [fetchFiles]);

  useEffect(() => {
    if (searchQuery !== '') {
      fetchFiles(true);
    }
  }, [searchQuery]);

  const handleCategoryChange = (cat) => {
    setActiveCategory(cat);
    setSelected(new Set());
    setSearchQuery('');
  };

  const handleUploadComplete = () => {
    fetchFiles(true);
    fetchStats();
  };

  const handleDelete = async (fileId) => {
    const isTrash = activeCategory === 'trash';
    try {
      if (isTrash) {
        await filesAPI.permanentDelete(fileId);
        toast.success('Permanently deleted');
      } else {
        await filesAPI.delete(fileId);
        toast.success('Moved to trash');
      }
      setFiles(prev => prev.filter(f => f.id !== fileId));
      fetchStats();
    } catch {
      toast.error('Delete failed');
    }
  };

  const handleRestore = async (fileId) => {
    try {
      await filesAPI.restore(fileId);
      toast.success('File restored');
      setFiles(prev => prev.filter(f => f.id !== fileId));
    } catch {
      toast.error('Restore failed');
    }
  };

  const handleRename = (file) => setRenameFile(file);

  const handleRenamed = (fileId, newName) => {
    setFiles(prev => prev.map(f => f.id === fileId ? { ...f, fileName: newName } : f));
  };

  const handleSelect = (fileId) => {
    setSelected(prev => {
      const next = new Set(prev);
      if (next.has(fileId)) next.delete(fileId);
      else next.add(fileId);
      return next;
    });
  };

  const handleSelectAll = () => {
    if (selected.size === files.length) {
      setSelected(new Set());
    } else {
      setSelected(new Set(files.map(f => f.id)));
    }
  };

  const handleBulkDelete = async () => {
    if (selected.size === 0) return;
    const isTrash = activeCategory === 'trash';
    const msg = isTrash 
      ? `Permanently delete ${selected.size} file(s)?`
      : `Move ${selected.size} file(s) to trash?`;
    
    if (!window.confirm(msg)) return;

    try {
      await filesAPI.bulkDelete([...selected], isTrash);
      toast.success(`${selected.size} file(s) deleted`);
      setFiles(prev => prev.filter(f => !selected.has(f.id)));
      setSelected(new Set());
      fetchStats();
    } catch {
      toast.error('Bulk delete failed');
    }
  };

  const categoryConfig = getCategoryConfig(activeCategory);
  const isTrash = activeCategory === 'trash';
  const pageTitle = activeCategory === 'all' ? 'All Files' : 
                    activeCategory === 'trash' ? 'Trash' : 
                    categoryConfig?.label;

  return (
    <div style={styles.app}>
      <Sidebar
        activeCategory={activeCategory}
        onCategoryChange={handleCategoryChange}
        stats={stats}
        collapsed={sidebarCollapsed}
        onToggle={() => setSidebarCollapsed(!sidebarCollapsed)}
      />

      <div style={styles.main}>
        <TopBar
          onSearch={handleSearch}
          onUpload={() => setShowUpload(true)}
          viewMode={viewMode}
          onViewModeChange={setViewMode}
        />

        {/* Stats bar - only show on main views */}
        {(activeCategory === 'all' && !searchQuery) && (
          <StatsBar stats={stats} onCategoryClick={handleCategoryChange} />
        )}

        {/* Content area */}
        <div style={styles.content}>
          {/* Content header */}
          <div style={styles.contentHeader}>
            <div style={styles.contentTitle}>
              <h2 style={styles.pageTitle}>{pageTitle}</h2>
              {pagination.total !== undefined && (
                <span style={styles.fileCount}>{pagination.total} file{pagination.total !== 1 ? 's' : ''}</span>
              )}
            </div>

            {/* Bulk actions */}
            {selected.size > 0 && (
              <motion.div
                initial={{ opacity: 0, x: 10 }}
                animate={{ opacity: 1, x: 0 }}
                style={styles.bulkActions}
              >
                <span style={styles.selectedCount}>{selected.size} selected</span>
                <button onClick={handleSelectAll} style={styles.bulkBtn}>
                  {selected.size === files.length ? 'Deselect all' : 'Select all'}
                </button>
                <button onClick={handleBulkDelete} style={{ ...styles.bulkBtn, ...styles.bulkBtnDanger }}>
                  🗑 Delete {selected.size}
                </button>
              </motion.div>
            )}
          </div>

          {/* List header (list view only) */}
          {viewMode === 'list' && files.length > 0 && (
            <div style={styles.listHeader}>
              <div onClick={handleSelectAll} style={styles.listCheckAll}>
                <div style={{ ...styles.listCheck, ...(selected.size === files.length && files.length > 0 ? styles.listCheckActive : {}) }}>
                  {selected.size === files.length && files.length > 0 && <span style={{ color: '#fff', fontSize: 9 }}>✓</span>}
                </div>
              </div>
              <div style={styles.listColIcon} />
              <div style={styles.listColName}>Name</div>
              <div style={styles.listColMeta}>Type</div>
              <div style={styles.listColMeta}>Size</div>
              <div style={styles.listColMeta}>Modified</div>
              <div style={styles.listColActions}>Actions</div>
            </div>
          )}

          {/* Files grid/list */}
          {loading && files.length === 0 ? (
            <div style={viewMode === 'grid' ? styles.fileGrid : styles.fileList}>
              {Array.from({ length: SKELETON_COUNT }).map((_, i) => (
                <div key={i} style={{
                  ...styles.skeleton,
                  ...(viewMode === 'list' ? styles.skeletonList : {})
                }} className="shimmer" />
              ))}
            </div>
          ) : files.length === 0 ? (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              style={styles.empty}
            >
              <div style={{ fontSize: 64 }}>
                {isTrash ? '🗑️' : searchQuery ? '🔍' : '☁️'}
              </div>
              <h3 style={styles.emptyTitle}>
                {isTrash ? 'Trash is empty' : searchQuery ? 'No results found' : 'No files yet'}
              </h3>
              <p style={styles.emptySub}>
                {isTrash ? 'Deleted files will appear here' : 
                 searchQuery ? `No files match "${searchQuery}"` :
                 'Upload files to get started'}
              </p>
              {!isTrash && !searchQuery && (
                <motion.button
                  onClick={() => setShowUpload(true)}
                  style={styles.emptyUploadBtn}
                  whileHover={{ scale: 1.03 }}
                  whileTap={{ scale: 0.97 }}
                >
                  + Upload Files
                </motion.button>
              )}
            </motion.div>
          ) : (
            <AnimatePresence mode="popLayout">
              <div style={viewMode === 'grid' ? styles.fileGrid : styles.fileList}>
                {files.map(file => (
                  <FileCard
                    key={file.id}
                    file={file}
                    viewMode={viewMode}
                    onPreview={setPreviewFile}
                    onRename={handleRename}
                    onDelete={handleDelete}
                    onRestore={handleRestore}
                    isTrash={isTrash}
                    selected={selected.has(file.id)}
                    onSelect={handleSelect}
                  />
                ))}
              </div>
            </AnimatePresence>
          )}

          {/* Load more */}
          {pagination.page < pagination.pages && (
            <div style={styles.loadMore}>
              <button
                onClick={() => { setPage(p => p + 1); fetchFiles(); }}
                style={styles.loadMoreBtn}
                disabled={loading}
              >
                {loading ? 'Loading...' : `Load more (${pagination.total - files.length} remaining)`}
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Modals */}
      <AnimatePresence>
        {showUpload && (
          <UploadModal
            onClose={() => setShowUpload(false)}
            onUploadComplete={handleUploadComplete}
          />
        )}
        {previewFile && (
          <PreviewModal
            file={previewFile}
            onClose={() => setPreviewFile(null)}
          />
        )}
        {renameFile && (
          <RenameModal
            file={renameFile}
            onClose={() => setRenameFile(null)}
            onRenamed={handleRenamed}
          />
        )}
      </AnimatePresence>
    </div>
  );
};

const styles = {
  app: {
    display: 'flex',
    height: '100vh',
    overflow: 'hidden',
  },
  main: {
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    overflow: 'hidden',
    minWidth: 0,
  },
  content: {
    flex: 1,
    overflowY: 'auto',
    padding: '20px 24px',
  },
  contentHeader: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 20,
    gap: 16,
    flexWrap: 'wrap',
  },
  contentTitle: { display: 'flex', alignItems: 'center', gap: 10 },
  pageTitle: {
    fontFamily: 'Syne, sans-serif',
    fontWeight: 700, fontSize: 22,
    color: 'var(--text-primary)',
  },
  fileCount: {
    fontSize: 12, color: 'var(--text-tertiary)',
    background: 'rgba(255,255,255,0.06)',
    padding: '3px 10px', borderRadius: 20,
    border: '1px solid var(--border-color)',
  },
  bulkActions: {
    display: 'flex', alignItems: 'center', gap: 10,
  },
  selectedCount: { fontSize: 13, color: 'var(--text-secondary)' },
  bulkBtn: {
    padding: '7px 14px',
    background: 'rgba(255,255,255,0.06)',
    border: '1px solid var(--border-color)',
    borderRadius: 8, color: 'var(--text-secondary)',
    fontSize: 13, fontFamily: 'DM Sans, sans-serif', cursor: 'pointer',
  },
  bulkBtnDanger: {
    background: 'rgba(239,68,68,0.1)',
    border: '1px solid rgba(239,68,68,0.25)',
    color: '#ef4444',
  },
  listHeader: {
    display: 'grid',
    gridTemplateColumns: '40px 44px 1fr 100px 80px 120px 140px',
    alignItems: 'center',
    padding: '8px 16px',
    marginBottom: 4,
    gap: 8,
    fontSize: 11, fontWeight: 600, letterSpacing: '0.5px',
    color: 'var(--text-tertiary)', textTransform: 'uppercase',
  },
  listCheckAll: { display: 'flex', justifyContent: 'center', cursor: 'pointer' },
  listCheck: {
    width: 16, height: 16,
    border: '1.5px solid var(--border-color)',
    borderRadius: 4,
    display: 'flex', alignItems: 'center', justifyContent: 'center',
  },
  listCheckActive: { background: 'var(--accent-primary)', border: '1.5px solid var(--accent-primary)' },
  listColIcon: {},
  listColName: {},
  listColMeta: {},
  listColActions: { textAlign: 'right' },
  fileGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))',
    gap: 12,
  },
  fileList: {
    display: 'flex', flexDirection: 'column', gap: 2,
    background: 'var(--bg-card)',
    border: '1px solid var(--border-color)',
    borderRadius: 14, overflow: 'hidden', padding: '4px',
  },
  skeleton: {
    height: 200, borderRadius: 14,
    background: 'rgba(255,255,255,0.04)',
  },
  skeletonList: {
    height: 52, borderRadius: 10,
  },
  empty: {
    display: 'flex', flexDirection: 'column',
    alignItems: 'center', justifyContent: 'center',
    gap: 12, padding: '80px 20px', textAlign: 'center',
  },
  emptyTitle: {
    fontFamily: 'Syne, sans-serif', fontWeight: 700,
    fontSize: 20, color: 'var(--text-primary)',
  },
  emptySub: { fontSize: 14, color: 'var(--text-secondary)', maxWidth: 300 },
  emptyUploadBtn: {
    marginTop: 8,
    padding: '11px 24px',
    background: 'linear-gradient(135deg, var(--accent-primary), var(--accent-secondary))',
    border: 'none', borderRadius: 12,
    color: '#fff', fontSize: 14, fontWeight: 600,
    fontFamily: 'DM Sans, sans-serif', cursor: 'pointer',
    boxShadow: '0 6px 20px rgba(99,102,241,0.35)',
  },
  loadMore: { display: 'flex', justifyContent: 'center', padding: '20px 0' },
  loadMoreBtn: {
    padding: '10px 24px',
    background: 'rgba(255,255,255,0.06)',
    border: '1px solid var(--border-color)',
    borderRadius: 10, color: 'var(--text-secondary)',
    fontSize: 14, fontFamily: 'DM Sans, sans-serif', cursor: 'pointer',
  },
};

export default Dashboard;
