import React, { useEffect, useRef, useCallback, useState } from 'react';
import WaveSurfer from 'wavesurfer.js';
import RegionsPlugin from 'wavesurfer.js/dist/plugins/regions.js';
import { 
  FileAudio, 
  Clock, 
  Music,
  Loader2,
  AlertTriangle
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
  setSelectedRegion,
  onError
}) => {
  const containerRef = useRef(null);
  const isInitializingRef = useRef(false);
  const currentAudioUrlRef = useRef(null);
  const [loadError, setLoadError] = useState(null);

  const initWaveSurfer = useCallback(() => {
    console.log('[Waveform] initWaveSurfer 被调用');
    console.log('[Waveform] containerRef.current:', !!containerRef.current);
    console.log('[Waveform] wavesurferRef.current:', !!wavesurferRef.current);
    console.log('[Waveform] isInitializingRef.current:', isInitializingRef.current);
    
    if (!containerRef.current) {
      console.log('[Waveform] 容器不存在，跳过初始化');
      return;
    }
    
    if (wavesurferRef.current) {
      console.log('[Waveform] wavesurfer 已存在，跳过初始化');
      return;
    }
    
    if (isInitializingRef.current) {
      console.log('[Waveform] 正在初始化中，跳过');
      return;
    }
    
    isInitializingRef.current = true;
    setLoadError(null);

    try {
      console.log('[Waveform] 创建 RegionsPlugin');
      const regions = RegionsPlugin.create({
        dragSelection: {
          slop: 5
        }
      });

      console.log('[Waveform] 创建 WaveSurfer 实例');
      const ws = WaveSurfer.create({
        container: containerRef.current,
        height: 200,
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

      console.log('[Waveform] WaveSurfer 创建成功:', ws);

      wavesurferRef.current = ws;
      regionsRef.current = regions;

      ws.on('ready', () => {
        console.log('[Waveform] wavesurfer ready 事件');
        isInitializingRef.current = false;
        try {
          const dur = ws.getDuration();
          console.log('[Waveform] 音频时长:', dur);
          onReady(true);
          onDurationChange(dur);
          setLoadError(null);
        } catch (err) {
          console.error('[Waveform] ready 事件处理错误:', err);
        }
      });

      ws.on('audioprocess', () => {
        try {
          onTimeUpdate(ws.getCurrentTime());
        } catch (err) {
          console.error('[Waveform] audioprocess 错误:', err);
        }
      });

      ws.on('seek', () => {
        try {
          onTimeUpdate(ws.getCurrentTime());
        } catch (err) {
          console.error('[Waveform] seek 错误:', err);
        }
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
        console.log('[Waveform] wavesurfer destroy 事件');
        onReady(false);
        isInitializingRef.current = false;
      });

      ws.on('error', (err) => {
        console.error('[Waveform] wavesurfer error 事件:', err);
        isInitializingRef.current = false;
        setLoadError(err?.message || '音频加载失败');
        onReady(false);
        if (onError) {
          onError(err?.message || '音频加载失败');
        }
      });

      ws.on('loading', (progress) => {
        console.log('[Waveform] 加载进度:', progress);
      });

      regions.on('region-created', (region) => {
        console.log('[Waveform] region-created:', region);
        if (!region.data?.annotationId) {
          region.setOptions({
            color: 'rgba(0, 212, 255, 0.25)',
            borderColor: '#00d4ff',
            borderWidth: 3,
            drag: true,
            resize: true
          });
          region.update();
          onRegionCreated(region);
        }
      });

      regions.on('region-updated', (region) => {
        onRegionUpdated(region);
      });

      regions.on('region-click', (region, e) => {
        if (e) e.stopPropagation();
        onRegionClick(region);
      });

      console.log('[Waveform] WaveSurfer 初始化完成');

    } catch (error) {
      console.error('[Waveform] 初始化 WaveSurfer 失败:', error);
      isInitializingRef.current = false;
      setLoadError(error?.message || '初始化波形显示失败');
      if (onError) {
        onError(error?.message || '初始化波形显示失败');
      }
    }

  }, [wavesurferRef, regionsRef, onReady, onDurationChange, onTimeUpdate, onPlayStatusChange, onRegionCreated, onRegionUpdated, onRegionClick, onError]);

  const loadAudio = useCallback(() => {
    console.log('[Waveform] loadAudio 被调用');
    console.log('[Waveform] audioUrl:', audioUrl);
    console.log('[Waveform] wavesurferRef.current:', !!wavesurferRef.current);
    console.log('[Waveform] currentAudioUrlRef.current:', currentAudioUrlRef.current);
    
    if (!audioUrl) {
      console.log('[Waveform] audioUrl 为空，跳过');
      return;
    }
    
    if (!wavesurferRef.current) {
      console.log('[Waveform] wavesurfer 未初始化，尝试初始化');
      initWaveSurfer();
      return;
    }
    
    if (currentAudioUrlRef.current === audioUrl) {
      console.log('[Waveform] 相同的 URL，跳过加载');
      return;
    }

    setLoadError(null);
    currentAudioUrlRef.current = audioUrl;

    console.log('[Waveform] 调用 wavesurfer.load(), URL:', audioUrl);
    
    try {
      wavesurferRef.current.load(audioUrl).then(() => {
        console.log('[Waveform] wavesurfer.load() 完成');
      }).catch((err) => {
        console.error('[Waveform] wavesurfer.load() 失败:', err);
        isInitializingRef.current = false;
        setLoadError(err?.message || '音频加载失败');
        if (onError) {
          onError(err?.message || '音频加载失败');
        }
      });
    } catch (error) {
      console.error('[Waveform] 调用 load 时同步错误:', error);
      isInitializingRef.current = false;
      setLoadError(error?.message || '音频加载失败');
      if (onError) {
        onError(error?.message || '音频加载失败');
      }
    }
  }, [audioUrl, wavesurferRef, initWaveSurfer, onError]);

  const clearAllRegions = useCallback(() => {
    if (regionsRef.current) {
      try {
        const regions = regionsRef.current.getRegions();
        regions.forEach(region => region.remove());
      } catch (err) {
        console.error('[Waveform] 清除 regions 错误:', err);
      }
    }
  }, [regionsRef]);

  const createAnnotationRegions = useCallback(() => {
    if (!regionsRef.current) return;
    
    try {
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
    } catch (error) {
      console.error('[Waveform] 创建标注 regions 错误:', error);
    }
  }, [annotations, regionsRef, clearAllRegions]);

  const handleContainerClick = useCallback((e) => {
    if (selectedRegion && regionsRef.current) {
      try {
        const regions = regionsRef.current.getRegions();
        const tempRegion = regions.find(r => !r.data?.annotationId);
        if (tempRegion) {
          tempRegion.remove();
          setSelectedRegion(null);
        }
      } catch (err) {
        console.error('[Waveform] 处理容器点击错误:', err);
      }
    }
  }, [selectedRegion, regionsRef, setSelectedRegion]);

  useEffect(() => {
    console.log('[Waveform] 组件挂载/更新，初始化 wavesurfer');
    initWaveSurfer();
    
    return () => {
      console.log('[Waveform] 组件清理 effect');
      if (wavesurferRef.current) {
        try {
          console.log('[Waveform] 销毁 wavesurfer 实例');
          wavesurferRef.current.destroy();
        } catch (err) {
          console.error('[Waveform] 销毁 wavesurfer 错误:', err);
        }
        wavesurferRef.current = null;
      }
      isInitializingRef.current = false;
      currentAudioUrlRef.current = null;
    };
  }, [initWaveSurfer, wavesurferRef]);

  useEffect(() => {
    console.log('[Waveform] audioUrl 变化:', audioUrl);
    if (wavesurferRef.current && audioUrl) {
      loadAudio();
    }
  }, [audioUrl, wavesurferRef, loadAudio]);

  useEffect(() => {
    createAnnotationRegions();
  }, [createAnnotationRegions]);

  const generateTimelineMarks = () => {
    if (!duration || isNaN(duration) || duration <= 0) return [];
    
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

  const displayFileName = () => {
    if (!audioFile) return '未加载音频';
    if (typeof audioFile === 'string') {
      return audioFile.split(/[/\\]/).pop();
    }
    return audioFile;
  };

  return (
    <div className="waveform-container" onClick={handleContainerClick}>
      <div className="waveform-header">
        <div className="waveform-title">
          <FileAudio className="waveform-title-icon" />
          <span className="waveform-title-text">
            {displayFileName()}
          </span>
        </div>
        
        {waveformReady && duration > 0 && !isNaN(duration) && (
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

      {loadError && (
        <div className="waveform-error">
          <AlertTriangle size={48} className="waveform-error-icon" />
          <p className="waveform-error-title">音频加载失败</p>
          <p className="waveform-error-message">{loadError}</p>
          <p className="waveform-error-hint">请尝试重新导入音频文件</p>
        </div>
      )}

      {!audioUrl && !isLoading && !loadError && (
        <div className="waveform-empty">
          <FileAudio className="waveform-empty-icon" />
          <p className="waveform-empty-text">点击上方按钮导入音频文件</p>
          <p className="waveform-empty-hint">支持 MP3、WAV、OGG、FLAC、M4A 格式</p>
        </div>
      )}

      {audioUrl && !isLoading && !loadError && (
        <div className="waveform-wrapper">
          {duration > 0 && !isNaN(duration) && (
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
          )}
          
          <div className="waveform-display">
            <div id="waveform" ref={containerRef}></div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Waveform;