import React, { useState, useEffect } from 'react';
import { X } from 'lucide-react';
import { ANNOTATION_TYPES, SEVERITY_LEVELS, formatTime, formatDuration } from '../types';

const AnnotationPanel = ({
  selectedRegion,
  selectedAnnotation,
  onAddAnnotation,
  onUpdateAnnotation,
  onCancel,
  setSelectedRegion,
  regionsRef
}) => {
  const [type, setType] = useState('noise');
  const [severity, setSeverity] = useState('medium');
  const [note, setNote] = useState('');
  const [isEditing, setIsEditing] = useState(false);

  useEffect(() => {
    if (selectedAnnotation) {
      setType(selectedAnnotation.type);
      setSeverity(selectedAnnotation.severity);
      setNote(selectedAnnotation.note || '');
      setIsEditing(true);
    } else if (selectedRegion) {
      setType('noise');
      setSeverity('medium');
      setNote('');
      setIsEditing(false);
    }
  }, [selectedRegion, selectedAnnotation]);

  const handleSubmit = () => {
    if (isEditing && selectedAnnotation) {
      onUpdateAnnotation(selectedAnnotation.id, {
        type,
        severity,
        note
      });
    } else if (selectedRegion) {
      onAddAnnotation({
        type,
        severity,
        note
      });
    }
    resetForm();
  };

  const handleCancel = () => {
    if (selectedRegion && regionsRef.current) {
      const regionId = Object.keys(regionsRef.current.regions.list).find(
        rid => !regionsRef.current.regions.list[rid].data?.annotationId
      );
      if (regionId) {
        regionsRef.current.regions.list[regionId].remove();
      }
    }
    resetForm();
    onCancel();
  };

  const resetForm = () => {
    setType('noise');
    setSeverity('medium');
    setNote('');
    setIsEditing(false);
  };

  if (!selectedRegion && !selectedAnnotation) {
    return null;
  }

  const currentStart = selectedRegion?.start ?? selectedAnnotation?.start ?? 0;
  const currentEnd = selectedRegion?.end ?? selectedAnnotation?.end ?? 0;

  return (
    <div className="annotation-panel">
      <div className="annotation-panel-header">
        <span className="annotation-panel-title">
          {isEditing ? '编辑标注' : '添加标注'}
        </span>
        <button 
          className="annotation-panel-close"
          onClick={handleCancel}
        >
          <X size={14} />
        </button>
      </div>

      <div className="selection-info">
        <span className="selection-time">
          {formatTime(currentStart)} → {formatTime(currentEnd)}
        </span>
        <span className="selection-duration">
          时长: {formatDuration(currentEnd - currentStart)}
        </span>
      </div>

      <div className="form-group">
        <label className="form-label">问题类型</label>
        <div className="type-options">
          {Object.values(ANNOTATION_TYPES).map((t) => (
            <div
              key={t.id}
              className={`type-option ${type === t.id ? 'selected' : ''}`}
              onClick={() => setType(t.id)}
            >
              <span className="type-option-name">
                <span 
                  className="type-option-dot"
                  style={{ backgroundColor: t.color }}
                ></span>
                {t.label}
              </span>
              <span className="type-option-desc">{t.description}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="form-group">
        <label className="form-label">严重程度</label>
        <div className="severity-options">
          {Object.values(SEVERITY_LEVELS).map((s) => (
            <div
              key={s.id}
              className={`severity-option ${severity === s.id ? 'selected' : ''}`}
              data-severity={s.id}
              onClick={() => setSeverity(s.id)}
            >
              <span 
                className="severity-option-text"
                style={{ color: severity === s.id ? s.color : 'var(--text-secondary)' }}
              >
                {s.label}
              </span>
            </div>
          ))}
        </div>
      </div>

      <div className="form-group">
        <label className="form-label">备注说明</label>
        <textarea
          className="form-textarea"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="添加详细说明（可选）..."
          rows={3}
        />
      </div>

      <div className="form-actions">
        <button
          className="form-btn form-btn-secondary"
          onClick={handleCancel}
        >
          取消
        </button>
        <button
          className="form-btn form-btn-primary"
          onClick={handleSubmit}
          disabled={!type}
        >
          {isEditing ? '保存修改' : '添加标注'}
        </button>
      </div>
    </div>
  );
};

export default AnnotationPanel;