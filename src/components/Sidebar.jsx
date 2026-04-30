import React, { useState } from 'react';
import { 
  List, 
  Edit, 
  Trash2, 
  ChevronDown, 
  ChevronRight,
  MessageSquare,
  AlertTriangle
} from 'lucide-react';
import AnnotationPanel from './AnnotationPanel';
import { ANNOTATION_TYPES, SEVERITY_LEVELS, formatTime, formatDuration } from '../types';

const Sidebar = ({
  annotations,
  selectedAnnotation,
  onJumpTo,
  onUpdate,
  onDelete,
  onAddAnnotation,
  selectedRegion,
  setSelectedRegion,
  regionsRef
}) => {
  const [expandedId, setExpandedId] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [editForm, setEditForm] = useState({
    type: '',
    severity: '',
    note: '',
    start: 0,
    end: 0
  });

  const toggleExpand = (id) => {
    setExpandedId(expandedId === id ? null : id);
  };

  const handleStartEdit = (annotation) => {
    setEditingId(annotation.id);
    setEditForm({
      type: annotation.type,
      severity: annotation.severity,
      note: annotation.note || '',
      start: annotation.start,
      end: annotation.end
    });
  };

  const handleCancelEdit = () => {
    setEditingId(null);
  };

  const handleSaveEdit = () => {
    if (editingId) {
      onUpdate(editingId, editForm);
      setEditingId(null);
    }
  };

  const getTypeInfo = (typeId) => {
    return Object.values(ANNOTATION_TYPES).find(t => t.id === typeId) || ANNOTATION_TYPES.NOISE;
  };

  const getSeverityInfo = (severityId) => {
    return Object.values(SEVERITY_LEVELS).find(s => s.id === severityId) || SEVERITY_LEVELS.MEDIUM;
  };

  const stats = {
    total: annotations.length,
    byType: Object.fromEntries(
      Object.keys(ANNOTATION_TYPES).map(key => [
        ANNOTATION_TYPES[key].id,
        annotations.filter(a => a.type === ANNOTATION_TYPES[key].id).length
      ])
    )
  };

  return (
    <div className="sidebar">
      <div className="sidebar-header">
        <div className="sidebar-title">
          <List className="sidebar-title-icon" />
          <span className="sidebar-title-text">标注列表</span>
        </div>
        <span className="sidebar-stats">
          共 {stats.total} 个
        </span>
      </div>

      <AnnotationPanel
        selectedRegion={selectedRegion}
        selectedAnnotation={editingId ? annotations.find(a => a.id === editingId) : null}
        onAddAnnotation={onAddAnnotation}
        onUpdateAnnotation={onUpdate}
        onCancel={() => {
          setSelectedRegion(null);
          setEditingId(null);
        }}
        setSelectedRegion={setSelectedRegion}
        regionsRef={regionsRef}
      />

      <div className="annotations-list">
        {annotations.length === 0 ? (
          <div className="annotation-empty">
            <MessageSquare className="annotation-empty-icon" />
            <p className="annotation-empty-text">暂无标注</p>
            <p className="annotation-empty-hint">在波形上拖动选择区域<br />来添加标注</p>
          </div>
        ) : (
          annotations.map((annotation) => {
            const typeInfo = getTypeInfo(annotation.type);
            const severityInfo = getSeverityInfo(annotation.severity);
            const isExpanded = expandedId === annotation.id;
            const isSelected = selectedAnnotation?.id === annotation.id;
            const isEditing = editingId === annotation.id;

            return (
              <div
                key={annotation.id}
                className={`annotation-item ${isExpanded ? 'expanded' : ''} ${isSelected ? 'selected' : ''}`}
              >
                <div 
                  className="annotation-item-header"
                  onClick={() => {
                    toggleExpand(annotation.id);
                    onJumpTo(annotation);
                  }}
                >
                  <span 
                    className="annotation-item-badge"
                    style={{ 
                      backgroundColor: `${typeInfo.color}20`,
                      color: typeInfo.color
                    }}
                  >
                    {typeInfo.label}
                  </span>

                  <span className="annotation-item-time">
                    {formatTime(annotation.start)}
                  </span>

                  <span 
                    className="annotation-item-badge"
                    style={{ 
                      backgroundColor: `${severityInfo.color}20`,
                      color: severityInfo.color
                    }}
                  >
                    {severityInfo.label}
                  </span>

                  <div className="annotation-item-actions">
                    <button
                      className="annotation-action-btn"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleStartEdit(annotation);
                      }}
                      title="编辑"
                    >
                      <Edit size={14} />
                    </button>
                    <button
                      className="annotation-action-btn delete"
                      onClick={(e) => {
                        e.stopPropagation();
                        onDelete(annotation.id);
                      }}
                      title="删除"
                    >
                      <Trash2 size={14} />
                    </button>
                    <button
                      className="annotation-action-btn"
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleExpand(annotation.id);
                      }}
                      title="展开"
                    >
                      {isExpanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                    </button>
                  </div>
                </div>

                {isExpanded && (
                  <div className="annotation-item-content">
                    {isEditing ? (
                      <div className="annotation-edit-form">
                        <div className="edit-form-group">
                          <label className="edit-form-label">问题类型</label>
                          <select
                            className="edit-form-input"
                            value={editForm.type}
                            onChange={(e) => setEditForm({ ...editForm, type: e.target.value })}
                          >
                            {Object.values(ANNOTATION_TYPES).map(t => (
                              <option key={t.id} value={t.id}>{t.label}</option>
                            ))}
                          </select>
                        </div>

                        <div className="edit-form-group">
                          <label className="edit-form-label">严重程度</label>
                          <select
                            className="edit-form-input"
                            value={editForm.severity}
                            onChange={(e) => setEditForm({ ...editForm, severity: e.target.value })}
                          >
                            {Object.values(SEVERITY_LEVELS).map(s => (
                              <option key={s.id} value={s.id}>{s.label}</option>
                            ))}
                          </select>
                        </div>

                        <div className="edit-form-group">
                          <label className="edit-form-label">起始时间</label>
                          <input
                            type="number"
                            className="edit-form-input"
                            value={editForm.start.toFixed(3)}
                            onChange={(e) => setEditForm({ ...editForm, start: parseFloat(e.target.value) })}
                            step="0.001"
                          />
                        </div>

                        <div className="edit-form-group">
                          <label className="edit-form-label">结束时间</label>
                          <input
                            type="number"
                            className="edit-form-input"
                            value={editForm.end.toFixed(3)}
                            onChange={(e) => setEditForm({ ...editForm, end: parseFloat(e.target.value) })}
                            step="0.001"
                          />
                        </div>

                        <div className="edit-form-group">
                          <label className="edit-form-label">备注</label>
                          <textarea
                            className="edit-form-textarea"
                            value={editForm.note}
                            onChange={(e) => setEditForm({ ...editForm, note: e.target.value })}
                            placeholder="添加备注..."
                          />
                        </div>

                        <div className="edit-form-actions">
                          <button
                            className="edit-form-btn edit-form-btn-secondary"
                            onClick={handleCancelEdit}
                          >
                            取消
                          </button>
                          <button
                            className="edit-form-btn edit-form-btn-primary"
                            onClick={handleSaveEdit}
                          >
                            保存
                          </button>
                        </div>
                      </div>
                    ) : (
                      <>
                        <div className="annotation-detail-row">
                          <span className="annotation-detail-label">类型</span>
                          <span className="annotation-detail-value">
                            {typeInfo.label} - {typeInfo.description}
                          </span>
                        </div>
                        <div className="annotation-detail-row">
                          <span className="annotation-detail-label">时间</span>
                          <span className="annotation-detail-value">
                            {formatTime(annotation.start)} → {formatTime(annotation.end)}
                            <span style={{ marginLeft: '8px', color: 'var(--text-muted)' }}>
                              ({formatDuration(annotation.end - annotation.start)})
                            </span>
                          </span>
                        </div>
                        <div className="annotation-detail-row">
                          <span className="annotation-detail-label">严重</span>
                          <span className="annotation-detail-value" style={{ color: severityInfo.color }}>
                            {severityInfo.label}
                          </span>
                        </div>
                        {annotation.note && (
                          <div className="annotation-note">
                            {annotation.note}
                          </div>
                        )}
                      </>
                    )}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};

export default Sidebar;