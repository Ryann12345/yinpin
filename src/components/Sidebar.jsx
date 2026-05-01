import React, { useState } from 'react';
import { 
  List, 
  Edit, 
  Trash2, 
  ChevronDown, 
  ChevronRight,
  MessageSquare,
  AlertTriangle,
  ChevronLeft,
  ChevronRight as ChevronRightIcon,
  Plus,
  Info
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
  regionsRef,
  filterType,
  filterSeverity,
  onFilterTypeChange,
  onFilterSeverityChange,
  onJumpToNext,
  onJumpToPrev,
  currentAnnotationIndex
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

  const filteredAnnotations = annotations.filter(annotation => {
    const typeMatch = filterType === 'all' || annotation.type === filterType;
    const severityMatch = filterSeverity === 'all' || annotation.severity === filterSeverity;
    return typeMatch && severityMatch;
  });

  const stats = {
    total: annotations.length,
    filtered: filteredAnnotations.length,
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
          共 {stats.total} 个{stats.filtered !== stats.total && ` (显示 ${stats.filtered} 个)`}
        </span>
      </div>

      <div className="filter-bar">
        <div className="filter-group">
          <label className="filter-label">类型筛选</label>
          <select
            className="filter-select"
            value={filterType}
            onChange={(e) => onFilterTypeChange(e.target.value)}
          >
            <option value="all">全部类型</option>
            {Object.values(ANNOTATION_TYPES).map(t => (
              <option key={t.id} value={t.id}>
                {t.label} ({stats.byType[t.id] || 0}
              </option>
            ))}
          </select>
        </div>

        <div className="filter-group">
          <label className="filter-label">严重程度</label>
          <select
            className="filter-select"
            value={filterSeverity}
            onChange={(e) => onFilterSeverityChange(e.target.value)}
          >
            <option value="all">全部程度</option>
            {Object.values(SEVERITY_LEVELS).map(s => (
              <option key={s.id} value={s.id}>
                {s.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="navigation-bar">
        <button
          className="nav-btn"
          onClick={onJumpToPrev}
          disabled={filteredAnnotations.length === 0}
          title="上一个问题 (Shift+Tab)"
        >
          <ChevronLeft size={18} />
          <span>上一个</span>
        </button>
        <div className="nav-info">
          {filteredAnnotations.length > 0 ? (
            <span>
              {currentAnnotationIndex >= 0 ? currentAnnotationIndex + 1 : 0} / {filteredAnnotations.length}
            </span>
          ) : (
            <span className="nav-info-empty">无标注</span>
          )}
        </div>
        <button
          className="nav-btn"
          onClick={onJumpToNext}
          disabled={filteredAnnotations.length === 0}
          title="下一个问题 (Tab)"
        >
          <span>下一个</span>
          <ChevronRightIcon size={18} />
        </button>
      </div>

      {!selectedRegion && !editingId && (
        <div className="add-annotation-section">
          <button
            className="add-annotation-btn"
            disabled={true}
            title="请先在波形上拖动选择区域"
          >
            <Plus size={18} />
            <span>新增标注</span>
          </button>
          <div className="add-annotation-hint">
            <Info size={14} />
            <span>请在波形上拖动鼠标选择区域来添加标注</span>
          </div>
        </div>
      )}

      {selectedRegion && !editingId && (
        <div className="add-annotation-section active">
          <button
            className="add-annotation-btn active"
            title="继续填写标注信息"
          >
            <Plus size={18} />
            <span>已选择区域，填写标注信息</span>
          </button>
        </div>
      )}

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

      <div className="keyboard-hints">
        <div className="keyboard-hints-title">快捷键提示</div>
        <div className="keyboard-hints-list">
          <div className="keyboard-hint-item">
            <kbd className="keyboard-key">Space</kbd>
            <span className="keyboard-hint-text">播放/暂停</span>
          </div>
          <div className="keyboard-hint-item">
            <kbd className="keyboard-key">Tab</kbd>
            <span className="keyboard-hint-text">下一个标注</span>
          </div>
          <div className="keyboard-hint-item">
            <kbd className="keyboard-key">Shift + Tab</kbd>
            <span className="keyboard-hint-text">上一个标注</span>
          </div>
          <div className="keyboard-hint-item">
            <kbd className="keyboard-key">Esc</kbd>
            <span className="keyboard-hint-text">取消选择</span>
          </div>
        </div>
      </div>

      <div className="annotations-list">
        {filteredAnnotations.length === 0 ? (
          <div className="annotation-empty">
            <MessageSquare className="annotation-empty-icon" />
            <p className="annotation-empty-text">
              {annotations.length === 0 ? '暂无标注' : '没有符合筛选条件的标注'}
            </p>
            <p className="annotation-empty-hint">
              {annotations.length === 0 ? '在波形上拖动选择区域<br />来添加标注' : '请调整筛选条件'}
            </p>
          </div>
        ) : (
          filteredAnnotations.map((annotation) => {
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