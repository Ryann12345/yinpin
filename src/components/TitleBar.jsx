import React from 'react';
import { 
  FileAudio, 
  Upload, 
  Download, 
  Minus, 
  Square, 
  X 
} from 'lucide-react';

const TitleBar = ({ onLoadAudio, onExportReport, hasAudio, hasAnnotations }) => {
  return (
    <div className="title-bar">
      <div className="title-bar-left">
        <div className="title-bar-logo">
          <div className="title-bar-logo-icon">
            <FileAudio size={16} />
          </div>
          <span className="title-bar-logo-text">音频审稿工具</span>
        </div>
        
        <div className="title-bar-actions">
          <button className="title-btn" onClick={onLoadAudio}>
            <Upload size={14} />
            导入音频
          </button>
          <button 
            className="title-btn title-btn-primary" 
            onClick={onExportReport}
            disabled={!hasAnnotations}
          >
            <Download size={14} />
            导出报告
          </button>
        </div>
      </div>

      <div className="window-controls">
        <button 
          className="window-btn" 
          onClick={() => window.electronAPI.minimizeWindow()}
        >
          <Minus size={14} />
        </button>
        <button 
          className="window-btn" 
          onClick={() => window.electronAPI.maximizeWindow()}
        >
          <Square size={12} />
        </button>
        <button 
          className="window-btn window-btn-close" 
          onClick={() => window.electronAPI.closeWindow()}
        >
          <X size={14} />
        </button>
      </div>
    </div>
  );
};

export default TitleBar;