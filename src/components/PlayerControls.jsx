import React, { useState, useRef, useEffect } from 'react';
import { 
  Play, 
  Pause, 
  SkipBack, 
  SkipForward, 
  Volume2, 
  VolumeX,
  Gauge
} from 'lucide-react';
import { formatTime, PLAYBACK_RATES } from '../types';

const PlayerControls = ({
  isPlaying,
  currentTime,
  duration,
  volume,
  playbackRate,
  waveformReady,
  onPlay,
  onPause,
  onSeek,
  onVolumeChange,
  onPlaybackRateChange
}) => {
  const progressRef = useRef(null);
  const [isDragging, setIsDragging] = useState(false);

  const progress = duration > 0 ? (currentTime / duration) * 100 : 0;

  const handleProgressClick = (e) => {
    if (!waveformReady || duration <= 0) return;
    
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const percentage = x / rect.width;
    const newTime = percentage * duration;
    
    onSeek(newTime);
  };

  const handleProgressMouseDown = (e) => {
    setIsDragging(true);
    handleProgressClick(e);
  };

  const handleProgressMouseMove = (e) => {
    if (!isDragging) return;
    handleProgressClick(e);
  };

  const handleProgressMouseUp = () => {
    setIsDragging(false);
  };

  useEffect(() => {
    if (isDragging) {
      const handleGlobalMouseMove = (e) => {
        if (progressRef.current) {
          const rect = progressRef.current.getBoundingClientRect();
          const x = Math.max(0, Math.min(e.clientX - rect.left, rect.width));
          const percentage = x / rect.width;
          const newTime = percentage * duration;
          onSeek(newTime);
        }
      };

      const handleGlobalMouseUp = () => {
        setIsDragging(false);
        window.removeEventListener('mousemove', handleGlobalMouseMove);
        window.removeEventListener('mouseup', handleGlobalMouseUp);
      };

      window.addEventListener('mousemove', handleGlobalMouseMove);
      window.addEventListener('mouseup', handleGlobalMouseUp);

      return () => {
        window.removeEventListener('mousemove', handleGlobalMouseMove);
        window.removeEventListener('mouseup', handleGlobalMouseUp);
      };
    }
  }, [isDragging, duration, onSeek]);

  const handleSkipBack = () => {
    if (!waveformReady) return;
    const newTime = Math.max(0, currentTime - 5);
    onSeek(newTime);
  };

  const handleSkipForward = () => {
    if (!waveformReady) return;
    const newTime = Math.min(duration, currentTime + 5);
    onSeek(newTime);
  };

  const handleTogglePlay = () => {
    if (!waveformReady) return;
    if (isPlaying) {
      onPause();
    } else {
      onPlay();
    }
  };

  return (
    <div className="player-controls">
      <div className="progress-bar">
        <span className="time-display">{formatTime(currentTime)}</span>
        
        <div 
          ref={progressRef}
          className="progress-track"
          onMouseDown={handleProgressMouseDown}
          onMouseMove={handleProgressMouseMove}
          onMouseUp={handleProgressMouseUp}
        >
          <div 
            className="progress-fill"
            style={{ width: `${progress}%` }}
          >
            <div className="progress-thumb"></div>
          </div>
        </div>
        
        <span className="time-display">{formatTime(duration)}</span>
      </div>

      <div className="controls-row">
        <div className="playback-controls">
          <button 
            className="control-btn"
            onClick={handleSkipBack}
            disabled={!waveformReady}
            title="后退 5 秒"
          >
            <SkipBack size={18} />
          </button>
          
          <button 
            className="control-btn control-btn-play"
            onClick={handleTogglePlay}
            disabled={!waveformReady}
            title={isPlaying ? '暂停' : '播放'}
          >
            {isPlaying ? <Pause size={20} /> : <Play size={20} />}
          </button>
          
          <button 
            className="control-btn"
            onClick={handleSkipForward}
            disabled={!waveformReady}
            title="前进 5 秒"
          >
            <SkipForward size={18} />
          </button>
        </div>

        <div className="volume-control">
          <button 
            className="control-btn"
            onClick={() => onVolumeChange(volume === 0 ? 1 : 0)}
            disabled={!waveformReady}
          >
            {volume === 0 ? <VolumeX size={18} /> : <Volume2 size={18} />}
          </button>
          
          <input
            type="range"
            className="volume-slider"
            min="0"
            max="1"
            step="0.01"
            value={volume}
            onChange={(e) => onVolumeChange(parseFloat(e.target.value))}
            disabled={!waveformReady}
          />
        </div>

        <div className="rate-control">
          <Gauge size={18} className="rate-icon" style={{ color: 'var(--text-secondary)' }} />
          
          <select
            className="rate-select"
            value={playbackRate}
            onChange={(e) => onPlaybackRateChange(parseFloat(e.target.value))}
            disabled={!waveformReady}
          >
            {PLAYBACK_RATES.map(rate => (
              <option key={rate} value={rate}>
                {rate}x
              </option>
            ))}
          </select>
        </div>
      </div>
    </div>
  );
};

export default PlayerControls;