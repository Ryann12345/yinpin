import React, { useState, useRef, useEffect, useCallback } from 'react';
import WaveSurfer from 'wavesurfer.js';
import RegionsPlugin from 'wavesurfer.js/dist/plugins/regions.js';
import { v4 as uuidv4 } from 'uuid';
import { ANNOTATION_TYPES, SEVERITY_LEVELS, formatTime, formatDuration, PLAYBACK_RATES } from './types';
import electronAPI, { isElectron } from './utils/electron';
import TitleBar from './components/TitleBar';
import Sidebar from './components/Sidebar';
import Waveform from './components/Waveform';
import PlayerControls from './components/PlayerControls';
import AnnotationPanel from './components/AnnotationPanel';
import './App.css';

function App() {
  const [audioFile, setAudioFile] = useState(null);
  const [audioUrl, setAudioUrl] = useState(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(1);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [annotations, setAnnotations] = useState([]);
  const [selectedAnnotation, setSelectedAnnotation] = useState(null);
  const [selectedRegion, setSelectedRegion] = useState(null);
  const [waveformReady, setWaveformReady] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  
  const [filterType, setFilterType] = useState('all');
  const [filterSeverity, setFilterSeverity] = useState('all');
  const [currentAnnotationIndex, setCurrentAnnotationIndex] = useState(-1);

  const wavesurferRef = useRef(null);
  const regionsRef = useRef(null);

  const handleLoadAudio = useCallback(async () => {
    console.log('[App] handleLoadAudio 被调用');
    console.log('[App] electronAPI 是否可用:', !!electronAPI);
    console.log('[App] isElectron:', isElectron());
    
    setIsLoading(true);
    setError(null);
    
    try {
      const result = await electronAPI.selectAudioFile();
      console.log('[App] selectAudioFile 返回:', result);
      
      if (result) {
        let audioFilePath = null;
        let audioFileName = null;
        let url = null;
        
        if (typeof result === 'string') {
          audioFilePath = result;
          audioFileName = result.split(/[/\\]/).pop();
          url = `file://${result.replace(/\\/g, '/')}`;
        } else if (result instanceof File) {
          audioFileName = result.name;
          url = URL.createObjectURL(result);
        } else if (result && result.path) {
          audioFilePath = result.path;
          audioFileName = result.name || result.path.split(/[/\\]/).pop();
          
          if (isElectron() && electronAPI.getAudioFileUrl) {
            const urlResult = await electronAPI.getAudioFileUrl(audioFilePath);
            console.log('[App] getAudioFileUrl 返回:', urlResult);
            if (urlResult && urlResult.success) {
              url = urlResult.url;
            } else {
              url = `file://${audioFilePath.replace(/\\/g, '/')}`;
            }
          } else {
            url = `file://${audioFilePath.replace(/\\/g, '/')}`;
          }
        }
        
        console.log('[App] 音频文件:', audioFileName);
        console.log('[App] 音频 URL:', url);
        
        setAudioFile(audioFileName || audioFilePath);
        setAudioUrl(url);
        setAnnotations([]);
        setSelectedAnnotation(null);
        setCurrentTime(0);
        setIsPlaying(false);
        setWaveformReady(false);
      } else {
        console.log('[App] 用户取消了文件选择');
      }
    } catch (error) {
      console.error('[App] 加载音频失败:', error);
      setError('加载音频失败: ' + error.message);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const handleExportReport = useCallback(async () => {
    if (annotations.length === 0) {
      alert('没有标注可导出');
      return;
    }

    const sortedAnnotations = [...annotations].sort((a, b) => a.start - b.start);
    
    const statsByType = Object.entries(ANNOTATION_TYPES).map(([key, type]) => ({
      id: type.id,
      label: type.label,
      color: type.color,
      count: annotations.filter(a => a.type === type.id).length,
      totalDuration: annotations
        .filter(a => a.type === type.id)
        .reduce((sum, a) => sum + (a.end - a.start), 0)
    }));

    const statsBySeverity = Object.entries(SEVERITY_LEVELS).map(([key, severity]) => ({
      id: severity.id,
      label: severity.label,
      color: severity.color,
      weight: severity.weight,
      count: annotations.filter(a => a.severity === severity.id).length,
      totalDuration: annotations
        .filter(a => a.severity === severity.id)
        .reduce((sum, a) => sum + (a.end - a.start), 0)
    }));

    const totalAnnotationDuration = annotations.reduce(
      (sum, a) => sum + (a.end - a.start), 
      0
    );

    const report = {
      version: '1.0.0',
      exportedAt: new Date().toISOString(),
      audioFile: {
        name: typeof audioFile === 'string' ? audioFile.split(/[/\\]/).pop() : audioFile,
        fullPath: audioFile
      },
      duration: {
        seconds: duration,
        formatted: formatTime(duration),
        humanReadable: formatDuration(duration)
      },
      annotations: sortedAnnotations.map(ann => ({
        id: ann.id,
        type: ann.type,
        typeLabel: Object.values(ANNOTATION_TYPES).find(t => t.id === ann.type)?.label || ann.type,
        severity: ann.severity,
        severityLabel: Object.values(SEVERITY_LEVELS).find(s => s.id === ann.severity)?.label || ann.severity,
        start: ann.start,
        end: ann.end,
        formattedStart: formatTime(ann.start),
        formattedEnd: formatTime(ann.end),
        duration: ann.end - ann.start,
        formattedDuration: formatDuration(ann.end - ann.start),
        note: ann.note || '',
        createdAt: ann.createdAt
      })),
      stats: {
        totalAnnotations: annotations.length,
        totalAnnotationDuration: totalAnnotationDuration,
        formattedTotalAnnotationDuration: formatDuration(totalAnnotationDuration),
        byType: statsByType,
        bySeverity: statsBySeverity,
        summary: {
          mostCommonType: statsByType.reduce(
            (max, t) => t.count > max.count ? t : max, 
            statsByType[0]
          )?.id,
          highestSeverityCount: statsBySeverity.find(s => s.id === 'high')?.count || 0,
          mediumSeverityCount: statsBySeverity.find(s => s.id === 'medium')?.count || 0,
          lowSeverityCount: statsBySeverity.find(s => s.id === 'low')?.count || 0
        }
      }
    };

    try {
      console.log('[App] 导出报告:', report);
      const savedPath = await electronAPI.saveJsonReport(report);
      if (savedPath) {
        console.log('[App] 报告已保存到:', savedPath);
        if (savedPath !== 'downloaded') {
          alert(`报告已导出到: ${savedPath}`);
        } else {
          alert('报告已下载');
        }
      }
    } catch (error) {
      console.error('[App] 导出报告失败:', error);
      alert('导出报告失败: ' + error.message);
    }
  }, [annotations, audioFile, duration]);

  const handleAddAnnotation = useCallback((annotationData) => {
    if (!selectedRegion) return;

    const newAnnotation = {
      id: uuidv4(),
      ...annotationData,
      start: selectedRegion.start,
      end: selectedRegion.end,
      createdAt: new Date().toISOString()
    };

    setAnnotations(prev => [...prev, newAnnotation]);
    
    if (regionsRef.current) {
      const region = regionsRef.current.regions.get(selectedRegion.id);
      if (region) {
        region.setOptions({
          color: `${ANNOTATION_TYPES[Object.keys(ANNOTATION_TYPES).find(k => ANNOTATION_TYPES[k].id === annotationData.type)]?.color || '#8b5cf6'}40`,
          data: { annotationId: newAnnotation.id }
        });
        region.update();
      }
    }

    setSelectedRegion(null);
  }, [selectedRegion]);

  const handleUpdateAnnotation = useCallback((id, updates) => {
    setAnnotations(prev => prev.map(ann => 
      ann.id === id ? { ...ann, ...updates } : ann
    ));

    const annotation = annotations.find(a => a.id === id);
    if (annotation && regionsRef.current) {
      const regionId = Object.keys(regionsRef.current.regions.list).find(
        rid => regionsRef.current.regions.list[rid].data?.annotationId === id
      );
      if (regionId) {
        const region = regionsRef.current.regions.list[regionId];
        if (updates.type) {
          region.setOptions({
            color: `${ANNOTATION_TYPES[Object.keys(ANNOTATION_TYPES).find(k => ANNOTATION_TYPES[k].id === updates.type)]?.color || '#8b5cf6'}40`
          });
          region.update();
        }
        if (updates.start !== undefined || updates.end !== undefined) {
          region.setOptions({
            start: updates.start ?? annotation.start,
            end: updates.end ?? annotation.end
          });
          region.update();
        }
      }
    }
  }, [annotations]);

  const handleDeleteAnnotation = useCallback((id) => {
    const annotation = annotations.find(a => a.id === id);
    if (annotation && regionsRef.current) {
      const regionId = Object.keys(regionsRef.current.regions.list).find(
        rid => regionsRef.current.regions.list[rid].data?.annotationId === id
      );
      if (regionId) {
        regionsRef.current.regions.list[regionId].remove();
      }
    }

    setAnnotations(prev => prev.filter(ann => ann.id !== id));
    if (selectedAnnotation?.id === id) {
      setSelectedAnnotation(null);
    }
  }, [annotations, selectedAnnotation]);

  const getFilteredAnnotations = useCallback(() => {
    return annotations.filter(annotation => {
      const typeMatch = filterType === 'all' || annotation.type === filterType;
      const severityMatch = filterSeverity === 'all' || annotation.severity === filterSeverity;
      return typeMatch && severityMatch;
    }).sort((a, b) => a.start - b.start);
  }, [annotations, filterType, filterSeverity]);

  const handleJumpToAnnotation = useCallback((annotation) => {
    const filtered = getFilteredAnnotations();
    const index = filtered.findIndex(a => a.id === annotation.id);
    if (index !== -1) {
      setCurrentAnnotationIndex(index);
    }
    
    setSelectedAnnotation(annotation);
    if (wavesurferRef.current) {
      wavesurferRef.current.setTime(annotation.start);
      if (regionsRef.current) {
        const regionId = Object.keys(regionsRef.current.regions.list).find(
          rid => regionsRef.current.regions.list[rid].data?.annotationId === annotation.id
        );
        if (regionId) {
          const region = regionsRef.current.regions.list[regionId];
          region.setOptions({ color: `${ANNOTATION_TYPES[Object.keys(ANNOTATION_TYPES).find(k => ANNOTATION_TYPES[k].id === annotation.type)]?.color || '#8b5cf6'}70` });
          region.update();
          
          setTimeout(() => {
            region.setOptions({ color: `${ANNOTATION_TYPES[Object.keys(ANNOTATION_TYPES).find(k => ANNOTATION_TYPES[k].id === annotation.type)]?.color || '#8b5cf6'}40` });
            region.update();
          }, 500);
        }
      }
    }
  }, [getFilteredAnnotations]);

  const handleJumpToNextAnnotation = useCallback(() => {
    const filtered = getFilteredAnnotations();
    if (filtered.length === 0) return;
    
    let nextIndex = currentAnnotationIndex + 1;
    if (nextIndex >= filtered.length) {
      nextIndex = 0;
    }
    
    setCurrentAnnotationIndex(nextIndex);
    const nextAnnotation = filtered[nextIndex];
    setSelectedAnnotation(nextAnnotation);
    
    if (wavesurferRef.current) {
      wavesurferRef.current.setTime(nextAnnotation.start);
    }
  }, [getFilteredAnnotations, currentAnnotationIndex]);

  const handleJumpToPrevAnnotation = useCallback(() => {
    const filtered = getFilteredAnnotations();
    if (filtered.length === 0) return;
    
    let prevIndex = currentAnnotationIndex - 1;
    if (prevIndex < 0) {
      prevIndex = filtered.length - 1;
    }
    
    setCurrentAnnotationIndex(prevIndex);
    const prevAnnotation = filtered[prevIndex];
    setSelectedAnnotation(prevAnnotation);
    
    if (wavesurferRef.current) {
      wavesurferRef.current.setTime(prevAnnotation.start);
    }
  }, [getFilteredAnnotations, currentAnnotationIndex]);

  const handlePlay = useCallback(() => {
    if (wavesurferRef.current) {
      wavesurferRef.current.play();
    }
  }, []);

  const handlePause = useCallback(() => {
    if (wavesurferRef.current) {
      wavesurferRef.current.pause();
    }
  }, []);

  const handleSeek = useCallback((time) => {
    if (wavesurferRef.current) {
      wavesurferRef.current.setTime(time);
    }
  }, []);

  const handleSetVolume = useCallback((vol) => {
    setVolume(vol);
    if (wavesurferRef.current) {
      wavesurferRef.current.setVolume(vol);
    }
  }, []);

  const handleSetPlaybackRate = useCallback((rate) => {
    setPlaybackRate(rate);
    if (wavesurferRef.current) {
      wavesurferRef.current.setPlaybackRate(rate);
    }
  }, []);

  const handleRegionCreated = useCallback((region) => {
    setSelectedRegion({
      id: region.id,
      start: region.start,
      end: region.end
    });
  }, []);

  const handleRegionUpdated = useCallback((region) => {
    if (region.data?.annotationId) {
      handleUpdateAnnotation(region.data.annotationId, {
        start: region.start,
        end: region.end
      });
    } else {
      setSelectedRegion({
        id: region.id,
        start: region.start,
        end: region.end
      });
    }
  }, [handleUpdateAnnotation]);

  const handleRegionClick = useCallback((region) => {
    if (region.data?.annotationId) {
      const annotation = annotations.find(a => a.id === region.data.annotationId);
      if (annotation) {
        setSelectedAnnotation(annotation);
      }
    }
  }, [annotations]);

  useEffect(() => {
    console.log('[App] 组件挂载');
    console.log('[App] isElectron:', isElectron());
    console.log('[App] electronAPI:', electronAPI);
    
    return () => {
      console.log('[App] 组件卸载');
      if (wavesurferRef.current) {
        wavesurferRef.current.destroy();
        wavesurferRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (error) {
      const timer = setTimeout(() => {
        setError(null);
      }, 5000);
      return () => clearTimeout(timer);
    }
  }, [error]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.tagName === 'SELECT') {
        return;
      }

      switch (e.key) {
        case ' ':
          e.preventDefault();
          if (isPlaying) {
            handlePause();
          } else {
            handlePlay();
          }
          break;
        case 'Tab':
          e.preventDefault();
          if (e.shiftKey) {
            handleJumpToPrevAnnotation();
          } else {
            handleJumpToNextAnnotation();
          }
          break;
        case 'ArrowLeft':
          if (e.ctrlKey || e.metaKey) {
            e.preventDefault();
            handleJumpToPrevAnnotation();
          }
          break;
        case 'ArrowRight':
          if (e.ctrlKey || e.metaKey) {
            e.preventDefault();
            handleJumpToNextAnnotation();
          }
          break;
        case 'Escape':
          if (selectedRegion && regionsRef.current) {
            const regionId = Object.keys(regionsRef.current.regions.list).find(
              rid => !regionsRef.current.regions.list[rid].data?.annotationId
            );
            if (regionId) {
              regionsRef.current.regions.list[regionId].remove();
            }
            setSelectedRegion(null);
          }
          setSelectedAnnotation(null);
          break;
        default:
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    isPlaying, 
    handlePlay, 
    handlePause, 
    handleJumpToNextAnnotation, 
    handleJumpToPrevAnnotation,
    selectedRegion,
    regionsRef,
    setSelectedRegion
  ]);

  return (
    <div className="app-container">
      {error && (
        <div className="error-toast">
          <span>⚠️</span>
          <span>{error}</span>
        </div>
      )}
      
      <div className={`environment-badge ${isElectron() ? 'electron' : 'browser'}`}>
        {isElectron() ? 'Electron 环境' : '浏览器环境'}
      </div>
      
      <TitleBar 
        onLoadAudio={handleLoadAudio}
        onExportReport={handleExportReport}
        hasAudio={!!audioFile}
        hasAnnotations={annotations.length > 0}
      />
      
      <div className="main-content">
        <div className="waveform-section">
          <Waveform
            audioUrl={audioUrl}
            audioFile={audioFile}
            wavesurferRef={wavesurferRef}
            regionsRef={regionsRef}
            isPlaying={isPlaying}
            currentTime={currentTime}
            duration={duration}
            waveformReady={waveformReady}
            isLoading={isLoading}
            annotations={annotations}
            onReady={setWaveformReady}
            onTimeUpdate={setCurrentTime}
            onDurationChange={setDuration}
            onPlayStatusChange={setIsPlaying}
            onRegionCreated={handleRegionCreated}
            onRegionUpdated={handleRegionUpdated}
            onRegionClick={handleRegionClick}
            selectedRegion={selectedRegion}
            setSelectedRegion={setSelectedRegion}
            onError={setError}
          />

          <PlayerControls
            isPlaying={isPlaying}
            currentTime={currentTime}
            duration={duration}
            volume={volume}
            playbackRate={playbackRate}
            waveformReady={waveformReady}
            onPlay={handlePlay}
            onPause={handlePause}
            onSeek={handleSeek}
            onVolumeChange={handleSetVolume}
            onPlaybackRateChange={handleSetPlaybackRate}
          />
        </div>

        <Sidebar
          annotations={annotations}
          selectedAnnotation={selectedAnnotation}
          onJumpTo={handleJumpToAnnotation}
          onUpdate={handleUpdateAnnotation}
          onDelete={handleDeleteAnnotation}
          onAddAnnotation={handleAddAnnotation}
          selectedRegion={selectedRegion}
          setSelectedRegion={setSelectedRegion}
          regionsRef={regionsRef}
          filterType={filterType}
          filterSeverity={filterSeverity}
          onFilterTypeChange={setFilterType}
          onFilterSeverityChange={setFilterSeverity}
          onJumpToNext={handleJumpToNextAnnotation}
          onJumpToPrev={handleJumpToPrevAnnotation}
          currentAnnotationIndex={currentAnnotationIndex}
        />
      </div>
    </div>
  );
}

export default App;