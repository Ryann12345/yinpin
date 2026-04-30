export const ANNOTATION_TYPES = {
  NOISE: {
    id: 'noise',
    label: '噪音',
    color: '#ef4444',
    description: '背景噪音、环境音、杂音等'
  },
  PAUSE_ERROR: {
    id: 'pause_error',
    label: '断句错误',
    color: '#f59e0b',
    description: '停顿位置错误、断句不当'
  },
  VOLUME: {
    id: 'volume',
    label: '音量异常',
    color: '#8b5cf6',
    description: '音量过大或过小、忽大忽小'
  },
  DUPLICATE: {
    id: 'duplicate',
    label: '重复内容',
    color: '#10b981',
    description: '重复录制、回读、卡顿'
  }
};

export const SEVERITY_LEVELS = {
  LOW: {
    id: 'low',
    label: '轻微',
    color: '#10b981',
    weight: 1
  },
  MEDIUM: {
    id: 'medium',
    label: '中等',
    color: '#f59e0b',
    weight: 2
  },
  HIGH: {
    id: 'high',
    label: '严重',
    color: '#ef4444',
    weight: 3
  }
};

export const PLAYBACK_RATES = [0.5, 0.75, 1.0, 1.25, 1.5, 1.75, 2.0];

export const formatTime = (seconds) => {
  if (!seconds || isNaN(seconds)) return '00:00.000';
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  const ms = Math.floor((seconds % 1) * 1000);
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${String(ms).padStart(3, '0')}`;
};

export const formatDuration = (seconds) => {
  if (!seconds || isNaN(seconds)) return '0s';
  if (seconds < 60) {
    return `${seconds.toFixed(1)}s`;
  }
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}m ${secs}s`;
};