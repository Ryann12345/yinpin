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
  const volumePercent = Math.round(volume * 100);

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
      <div className="player-top-row">
        <span className="player-time-display current-time">
          {formatTime(currentTime)}
        </span>
        
        <div 
          ref={progressRef}
          className="player-progress-track"
          onMouseDown={handleProgressMouseDown}
          onMouseMove={handleProgressMouseMove}
          onMouseUp={handleProgressMouseUp}
        >
          <div 
            className="player-progress-fill"
            style={{ width: `${progress}%` }}
          >
            <div className="player-progress-thumb"></div>
          </div>
        </div>
        
        <span className="player-time-display duration-time">
          {formatTime(duration)}
        </span>
      </div>

      <div className="player-bottom-row">
        <div className="player-playback-controls">
          <button 
            className="player-control-btn skip-btn"
            onClick={handleSkipBack}
            disabled={!waveformReady}
            title="后退 5 秒 (←)"
          >
            <SkipBack size={20} />
          </button>
          
          <button 
            className="player-control-btn play-btn"
            onClick={handleTogglePlay}
            disabled={!waveformReady}
            title={isPlaying ? '暂停 (空格)' : '播放 (空格)'}
          >
            {isPlaying ? <Pause size={28} /> : <Play size={28} />}
          </button>
          
          <button 
            className="player-control-btn skip-btn"
            onClick={handleSkipForward}
            disabled={!waveformReady}
            title="前进 5 秒 (→)"
          >
            <SkipForward size={20} />
          </button>
        </div>

        <div className="player-right-controls">
          <div className="player-volume-control">
            <button 
              className="player-volume-btn"
              onClick={() => onVolumeChange(volume === 0 ? 1 : 0)}
              disabled={!waveformReady}
              title={volume === 0 ? '取消静音' : '静音'}
            >
              {volume === 0 ? <VolumeX size={20} /> : <Volume2 size={20} />}
            </button>
            
            <div className="player-volume-slider-container">
              <input
                type="range"
                className="player-volume-slider"
                min="0"
                max="1"
                step="0.01"
                value={volume}
                onChange={(e) => onVolumeChange(parseFloat(e.target.value))}
                disabled={!waveformReady}
              />
              <div 
                className="player-volume-fill"
                style={{ width: `${volumePercent}%` }}
              ></div>
            </div>
            
            <span className="player-volume-value">
              {volumePercent}%
            </span>
          </div>

          <div className="player-rate-control">
            <Gauge size={18} className="player-rate-icon" />
            
            <select
              className="player-rate-select"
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
    </div>
  );
};

export default PlayerControls;
