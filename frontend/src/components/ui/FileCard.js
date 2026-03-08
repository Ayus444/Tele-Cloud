import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { formatFileSize, formatDate, getFileIcon, truncateFileName, isPreviewable } from '../../utils/helpers';
import { filesAPI } from '../../utils/api';
import toast from 'react-hot-toast';

const FileCard = ({ file, viewMode, onPreview, onRename, onDelete, onRestore, isTrash, selected, onSelect }) => {
  const [downloading, setDownloading] = useState(false);
  const [showActions, setShowActions] = useState(false);

  const icon = getFileIcon(file.extension, file.mimeType, file.category);
  const previewType = isPreviewable(file.category, file.mimeType);
  const thumbnailUrl = file.hasThumbnail ? filesAPI.getThumbnailUrl(file.id) : null;
  const isImage = file.category === 'images';

  const handleDownload = async (e) => {
    e.stopPropagation();
    if (downloading) return;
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

  const handleDelete = (e) => {
    e.stopPropagation();
    onDelete(file.id);
  };

  const handleRestore = (e) => {
    e.stopPropagation();
    onRestore(file.id);
  };

  const handlePreview = () => {
    if (previewType) onPreview(file);
  };

  if (viewMode === 'list') {
    return (
      <motion.div
        layout
        initial={{ opacity: 0, y: 4 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0 }}
        style={{
          ...listStyles.row,
          ...(selected ? listStyles.rowSelected : {})
        }}
        onMouseEnter={() => setShowActions(true)}
        onMouseLeave={() => setShowActions(false)}
        onClick={handlePreview}
      >
        {/* Checkbox */}
        <div onClick={e => { e.stopPropagation(); onSelect(file.id); }} style={listStyles.checkWrap}>
          <div style={{ ...listStyles.check, ...(selected ? listStyles.checkActive : {}) }}>
            {selected && <span style={{ color: '#fff', fontSize: 10 }}>✓</span>}
          </div>
        </div>

        {/* Icon / thumbnail */}
        <div style={listStyles.iconWrap}>
          {(isImage || thumbnailUrl) ? (
            <img
              src={thumbnailUrl || filesAPI.getPreviewUrl(file.id)}
              alt=""
              style={listStyles.thumb}
              onError={e => { e.target.style.display = 'none'; e.target.nextSibling.style.display = 'flex'; }}
            />
          ) : null}
          <span style={{ fontSize: 20 }}>{icon}</span>
        </div>

        {/* Name */}
        <div style={listStyles.nameCol}>
          <span style={listStyles.name} title={file.fileName}>{truncateFileName(file.fileName, 50)}</span>
        </div>

        {/* Category */}
        <div style={listStyles.meta}>{file.category}</div>

        {/* Size */}
        <div style={listStyles.meta}>{formatFileSize(file.fileSize)}</div>

        {/* Date */}
        <div style={listStyles.meta}>{formatDate(file.uploadDate)}</div>

        {/* Actions */}
        <div style={{ ...listStyles.actions, opacity: showActions ? 1 : 0 }}>
          {isTrash ? (
            <button onClick={handleRestore} style={listStyles.actionBtn} title="Restore">↩️</button>
          ) : (
            <>
              {previewType && <button onClick={handlePreview} style={listStyles.actionBtn} title="Preview">👁</button>}
              <button onClick={handleDownload} style={listStyles.actionBtn} title="Download" disabled={downloading}>
                {downloading ? '⏳' : '⬇'}
              </button>
              <button onClick={e => { e.stopPropagation(); onRename(file); }} style={listStyles.actionBtn} title="Rename">✏️</button>
              <button onClick={handleDelete} style={listStyles.actionBtnDanger} title="Delete">🗑</button>
            </>
          )}
        </div>
      </motion.div>
    );
  }

  // Grid view
  return (
    <motion.div
      layout
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.95 }}
      style={{
        ...gridStyles.card,
        ...(selected ? gridStyles.cardSelected : {})
      }}
      onMouseEnter={() => setShowActions(true)}
      onMouseLeave={() => setShowActions(false)}
    >
      {/* Select checkbox */}
      <div
        onClick={e => { e.stopPropagation(); onSelect(file.id); }}
        style={{ ...gridStyles.checkbox, opacity: showActions || selected ? 1 : 0 }}
      >
        <div style={{ ...gridStyles.check, ...(selected ? gridStyles.checkActive : {}) }}>
          {selected && <span style={{ color: '#fff', fontSize: 9 }}>✓</span>}
        </div>
      </div>

      {/* Thumbnail area */}
      <div
        style={gridStyles.thumbArea}
        onClick={handlePreview}
        title={previewType ? 'Click to preview' : undefined}
      >
        {(isImage || thumbnailUrl) ? (
          <img
            src={thumbnailUrl || filesAPI.getPreviewUrl(file.id)}
            alt={file.fileName}
            style={gridStyles.thumbImg}
            onError={e => {
              e.target.style.display = 'none';
            }}
          />
        ) : (
          <span style={{ fontSize: 40 }}>{icon}</span>
        )}

        {/* Hover overlay */}
        {showActions && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            style={gridStyles.overlay}
          >
            {isTrash ? (
              <button onClick={handleRestore} style={gridStyles.overlayBtn}>↩️ Restore</button>
            ) : (
              <>
                {previewType && (
                  <button onClick={handlePreview} style={gridStyles.overlayBtn}>👁 Preview</button>
                )}
                <button onClick={handleDownload} style={gridStyles.overlayBtn} disabled={downloading}>
                  {downloading ? '⏳' : '⬇'} Download
                </button>
              </>
            )}
          </motion.div>
        )}
      </div>

      {/* File info */}
      <div style={gridStyles.info}>
        <div style={gridStyles.fileName} title={file.fileName}>
          {truncateFileName(file.fileName, 28)}
        </div>
        <div style={gridStyles.fileMeta}>
          <span>{formatFileSize(file.fileSize)}</span>
          <span style={gridStyles.dot}>·</span>
          <span>{formatDate(file.uploadDate)}</span>
        </div>
      </div>

      {/* Actions row */}
      {!isTrash && showActions && (
        <motion.div
          initial={{ opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          style={gridStyles.actionRow}
        >
          <button
            onClick={e => { e.stopPropagation(); onRename(file); }}
            style={gridStyles.actionBtn}
            title="Rename"
          >✏️</button>
          <button
            onClick={handleDelete}
            style={{ ...gridStyles.actionBtn, ...gridStyles.actionBtnDanger }}
            title="Delete"
          >🗑️</button>
        </motion.div>
      )}
    </motion.div>
  );
};

const gridStyles = {
  card: {
    background: 'var(--bg-card)',
    border: '1px solid var(--border-color)',
    borderRadius: 14,
    overflow: 'hidden',
    transition: 'all 0.2s',
    position: 'relative',
    cursor: 'pointer',
  },
  cardSelected: {
    border: '1px solid var(--accent-primary)',
    background: 'rgba(99,102,241,0.08)',
  },
  checkbox: {
    position: 'absolute', top: 10, left: 10, zIndex: 5,
    transition: 'opacity 0.15s',
  },
  check: {
    width: 18, height: 18,
    background: 'rgba(0,0,0,0.5)',
    border: '1.5px solid rgba(255,255,255,0.3)',
    borderRadius: 5,
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    cursor: 'pointer',
  },
  checkActive: {
    background: 'var(--accent-primary)',
    border: '1.5px solid var(--accent-primary)',
  },
  thumbArea: {
    height: 140,
    background: 'rgba(255,255,255,0.03)',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    position: 'relative', overflow: 'hidden',
  },
  thumbImg: {
    width: '100%', height: '100%', objectFit: 'cover',
  },
  overlay: {
    position: 'absolute', inset: 0,
    background: 'rgba(0,0,0,0.65)',
    display: 'flex', flexDirection: 'column',
    alignItems: 'center', justifyContent: 'center', gap: 8,
  },
  overlayBtn: {
    padding: '7px 16px',
    background: 'rgba(255,255,255,0.15)',
    backdropFilter: 'blur(8px)',
    border: '1px solid rgba(255,255,255,0.2)',
    borderRadius: 8, color: '#fff', fontSize: 12, fontWeight: 500,
    fontFamily: 'DM Sans, sans-serif', cursor: 'pointer',
  },
  info: { padding: '12px 14px 10px' },
  fileName: {
    fontSize: 13, fontWeight: 500, color: 'var(--text-primary)',
    overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
    marginBottom: 4,
  },
  fileMeta: { fontSize: 11, color: 'var(--text-tertiary)', display: 'flex', gap: 4 },
  dot: { opacity: 0.4 },
  actionRow: {
    padding: '0 14px 12px',
    display: 'flex', justifyContent: 'flex-end', gap: 6,
  },
  actionBtn: {
    padding: '5px 8px',
    background: 'rgba(255,255,255,0.06)',
    border: '1px solid var(--border-color)',
    borderRadius: 7, cursor: 'pointer', fontSize: 13,
  },
  actionBtnDanger: {
    background: 'rgba(239,68,68,0.1)',
    border: '1px solid rgba(239,68,68,0.2)',
  },
};

const listStyles = {
  row: {
    display: 'grid',
    gridTemplateColumns: '40px 44px 1fr 100px 80px 120px 140px',
    alignItems: 'center',
    padding: '10px 16px',
    borderRadius: 10,
    cursor: 'pointer',
    transition: 'background 0.15s',
    background: 'transparent',
    gap: 8,
  },
  rowSelected: {
    background: 'rgba(99,102,241,0.08)',
  },
  checkWrap: { display: 'flex', justifyContent: 'center' },
  check: {
    width: 16, height: 16,
    border: '1.5px solid var(--border-color)',
    borderRadius: 4,
    cursor: 'pointer',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
  },
  checkActive: {
    background: 'var(--accent-primary)', border: '1.5px solid var(--accent-primary)',
  },
  iconWrap: { display: 'flex', alignItems: 'center', justifyContent: 'center' },
  thumb: { width: 32, height: 32, objectFit: 'cover', borderRadius: 6 },
  nameCol: { minWidth: 0 },
  name: {
    fontSize: 13, fontWeight: 500, color: 'var(--text-primary)',
    overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
    display: 'block',
  },
  meta: { fontSize: 12, color: 'var(--text-tertiary)', whiteSpace: 'nowrap' },
  actions: {
    display: 'flex', gap: 6, justifyContent: 'flex-end',
    transition: 'opacity 0.15s',
  },
  actionBtn: {
    padding: '4px 8px', background: 'rgba(255,255,255,0.06)',
    border: '1px solid var(--border-color)',
    borderRadius: 6, cursor: 'pointer', fontSize: 12,
  },
  actionBtnDanger: {
    background: 'rgba(239,68,68,0.1)',
    border: '1px solid rgba(239,68,68,0.2)',
  },
};

export default FileCard;
