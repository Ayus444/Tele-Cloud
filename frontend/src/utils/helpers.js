// Format file size to human readable
export const formatFileSize = (bytes) => {
  if (!bytes || bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
};

// Format date
export const formatDate = (dateStr) => {
  const date = new Date(dateStr);
  const now = new Date();
  const diff = now - date;
  
  const minutes = Math.floor(diff / 60000);
  const hours = Math.floor(diff / 3600000);
  const days = Math.floor(diff / 86400000);
  
  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${minutes}m ago`;
  if (hours < 24) return `${hours}h ago`;
  if (days < 7) return `${days}d ago`;
  
  return date.toLocaleDateString('en-US', { 
    month: 'short', 
    day: 'numeric', 
    year: date.getFullYear() !== now.getFullYear() ? 'numeric' : undefined 
  });
};

// Get file icon emoji/color based on category
export const getCategoryConfig = (category) => {
  const configs = {
    images: { icon: '🖼️', color: '#f59e0b', bg: 'rgba(245, 158, 11, 0.15)', label: 'Images' },
    videos: { icon: '🎬', color: '#ef4444', bg: 'rgba(239, 68, 68, 0.15)', label: 'Videos' },
    documents: { icon: '📄', color: '#3b82f6', bg: 'rgba(59, 130, 246, 0.15)', label: 'Documents' },
    audio: { icon: '🎵', color: '#10b981', bg: 'rgba(16, 185, 129, 0.15)', label: 'Audio' },
    archives: { icon: '📦', color: '#f97316', bg: 'rgba(249, 115, 22, 0.15)', label: 'Archives' },
    other: { icon: '📎', color: '#6b7280', bg: 'rgba(107, 114, 128, 0.15)', label: 'Other' },
  };
  return configs[category] || configs.other;
};

// Get file icon based on extension
export const getFileIcon = (extension, mimeType, category) => {
  const ext = (extension || '').toLowerCase();
  const mime = (mimeType || '').toLowerCase();
  
  if (category === 'images') return '🖼️';
  if (category === 'videos') return '🎬';
  if (category === 'audio') return '🎵';
  
  const iconMap = {
    pdf: '📕', doc: '📝', docx: '📝', txt: '📄', rtf: '📄',
    xls: '📊', xlsx: '📊', csv: '📊',
    ppt: '📊', pptx: '📊',
    zip: '📦', rar: '📦', '7z': '📦', tar: '📦', gz: '📦',
    js: '⚙️', ts: '⚙️', py: '🐍', html: '🌐', css: '🎨',
    json: '📋', xml: '📋', sql: '🗄️',
    exe: '⚙️', dmg: '💿', iso: '💿',
    apk: '📱',
  };
  
  return iconMap[ext] || '📎';
};

// Check if file is previewable
export const isPreviewable = (category, mimeType) => {
  if (category === 'images') return 'image';
  if (category === 'videos') return 'video';
  if (category === 'audio') return 'audio';
  if (mimeType === 'application/pdf') return 'pdf';
  if (mimeType?.startsWith('text/')) return 'text';
  return null;
};

// Truncate long file names
export const truncateFileName = (name, maxLength = 30) => {
  if (name.length <= maxLength) return name;
  const ext = name.includes('.') ? '.' + name.split('.').pop() : '';
  const baseName = name.slice(0, name.length - ext.length);
  return baseName.slice(0, maxLength - ext.length - 3) + '...' + ext;
};

// Format storage percentage
export const getStoragePercentage = (used, limit) => {
  if (!limit) return 0;
  return Math.min((used / limit) * 100, 100);
};

// Storage color based on percentage
export const getStorageColor = (percentage) => {
  if (percentage < 60) return '#10b981';
  if (percentage < 80) return '#f59e0b';
  return '#ef4444';
};
