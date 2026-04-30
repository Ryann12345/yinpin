import React, { useEffect, useRef, useCallback } from 'react';
import WaveSurfer from 'wavesurfer.js';
import RegionsPlugin from 'wavesurfer.js/dist/plugins/regions.js';
import { 
  FileAudio, 
  Clock, 
  Music,
  Loader2
} from 'lucide-react';
import { formatTime, formatDuration, ANNOTATION_TYPES } from '../types';

const Waveform = ({
  audioUrl,
  audioFile,
  wavesurferRef,
  regionsRef,
  isPlaying,
  currentTime,
  duration,
  waveformReady,
  isLoading,
  annotations,
  onReady,
  onTimeUpdate,
  onDurationChange,
  onPlayStatusChange,
  onRegionCreated,
  onRegionUpdated,
  onRegionClick,
  selectedRegion,
  setSelectedRegion
}) => {
  const containerRef = useRef(null);
  const isInitializingRef = useRef(false);

  const initWaveSurfer = useCallback(() => {
    if (!containerRef.current || isInitializingRef.current || wavesurferRef.current) return;
    
    isInitializingRef.current = true;

    const regions = RegionsPlugin.create({
      dragSelection: {
        slop: 5
      }
    });

    const ws = WaveSurfer.create({
      container: containerRef.current,
      height: 'auto',
      waveColor: '#2a2a3a',
      progressColor: '#00d4ff',
      cursorColor: '#7c3aed',
      cursorWidth: 2,
      barWidth: 2,
      barGap: 3,
      barRadius: 2,
      normalize: true,
      minPxPerSec: 50,
      fillParent: true,
      mediaControls: false,
      plugins: [regions]
    });

    wavesurferRef.current = ws;
    regionsRef.current = regions;

    ws.on('ready', () => {
      onReady(true);
      onDurationChange(ws.getDuration());
      isInitializingRef.current = false;
    });

    ws.on('audioprocess', () => {
      onTimeUpdate(ws.getCurrentTime());
    });

    ws.on('seek', () => {
      onTimeUpdate(ws.getCurrentTime());
    });

    ws.on('play', () => {
      onPlayStatusChange(true);
    });

    ws.on('pause', () => {
      onPlayStatusChange(false);
    });

    ws.on('finish', () => {
      onPlayStatusChange(false);
    });

    ws.on('destroy', () => {
      onReady(false);
      isInitializingRef.current = false;
    });

    regions.on('region-created', (region) => {
      if (!region.data?.annotationId) {
        onRegionCreated(region);
      }
    });

    regions.on('region-updated', (region) => {
      onRegionUpdated(region);
    });

    regions.on('region-click', (region, e) => {
      e.stopPropagation();
      onRegionClick(region);
    });

  }, [wavesurferRef, regionsRef, onReady, onDurationChange, onTimeUpdate, onPlayStatusChange, onRegionCreated, onRegionUpdated, onRegionClick]);

  const loadAudio = useCallback(() => {
    if (!audioUrl || !wavesurferRef.current) return;
    wavesurferRef.current.load(audioUrl);
  }, [audioUrl, wavesurferRef]);

  const clearAllRegions = useCallback(() => {
    if (regionsRef.current) {
      regionsRef.current.regions.clear();
    }
  }, [regionsRef]);

  const createAnnotationRegions = useCallback(() => {
    if (!regionsRef.current) return;
    
    clearAllRegions();
    
    annotations.forEach(annotation => {
      const typeInfo = Object.values(ANNOTATION_TYPES).find(t => t.id === annotation.type);
      
      regionsRef.current.addRegion({
        start: annotation.start,
        end: annotation.end,
        color: `${typeInfo?.color || '#8b5cf6'}40`,
        drag: true,
        resize: true,
        data: {
          annotationId: annotation.id
        }
      });
    });
  }, [annotations, regionsRef, clearAllRegions]);

  const handleContainerClick = useCallback((e) => {
    if (selectedRegion && regionsRef.current) {
      const regionId = Object.keys(regionsRef.current.regions.list).find(
        rid => !regionsRef.current.regions.list[rid].data?.annotationId
      );
      if (regionId) {
        regionsRef.current.regions.list[regionId].remove();
        setSelectedRegion(null);
      }
    }
  }, [selectedRegion, regionsRef, setSelectedRegion]);

  useEffect(() => {
    initWaveSurfer();
    
    return () => {
      if (wavesurferRef.current) {
        wavesurferRef.current.destroy();
        wavesurferRef.current = null;
      }
      isInitializingRef.current = false;
    };
  }, [initWaveSurfer, wavesurferRef]);

  useEffect(() => {
    if (wavesurferRef.current && audioUrl) {
      loadAudio();
    }
  }, [audioUrl, wavesurferRef, loadAudio]);

  useEffect(() => {
    createAnnotationRegions();
  }, [createAnnotationRegions]);

  const generateTimelineMarks = () => {
    if (!duration) return [];
    
    const marks = [];
    const interval = Math.max(5, Math.floor(duration / 10));
    
    for (let t = 0; t <= duration; t += interval) {
      marks.push({
        time: t,
        label: formatTime(t).split('.')[0]
      });
    }
    
    return marks;
  };

  const timelineMarks = generateTimelineMarks();

  return (
    <div className="waveform-container" onClick={handleContainerClick}>
      <div className="waveform-header">
        <div className="waveform-title">
          <FileAudio className="waveform-title-icon" />
          <span className="waveform-title-text">
            {audioFile ? audioFile.split(/[/\\]/).pop() : '未加载音频'}
          </span>
        </div>
        
        {waveformReady && (
          <div className="waveform-info">
            <div className="waveform-info-item">
              <Clock size={14} />
              <span>{formatTime(duration)}</span>
            </div>
            <div className="waveform-info-item">
              <Music size={14} />
              <span>{formatDuration(duration)}</span>
            </div>
          </div>
        )}
      </div>

      {isLoading && (
        <div className="waveform-loading">
          <div className="waveform-loading-spinner"></div>
          <span className="waveform-loading-text">正在加载音频...</span>
        </div>
      )}

      {!audioUrl && !isLoading && (
        <div className="waveform-empty">
          <FileAudio className="waveform-empty-icon" />
          <p className="waveform-empty-text">点击上方按钮导入音频文件</p>
          <p className="waveform-empty-hint">支持 MP3、WAV、OGG、FLAC、M4A 格式</p>
        </div>
      )}

      {audioUrl && !isLoading && (
        <div className="waveform-wrapper">
          <div className="waveform-timeline">
            <div className="timeline-marks">
              {timelineMarks.map((mark, index) => (
                <div key={index} className="timeline-mark">
                  <div className="timeline-mark-line"></div>
                  <span className="timeline-mark-text">{mark.label}</span>
                </div>
              ))}
            </div>
          </div>
          
          <div className="waveform-display">
            <div id="waveform" ref={containerRef}></div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Waveform;