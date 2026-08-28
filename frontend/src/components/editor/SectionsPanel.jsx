import React, { useState } from 'react';

const SectionsPanel = ({ 
    sectionsOrder, 
    visibleSections, 
    onToggleSection, 
    onReorderSections, 
    onAddSection 
}) => {
    const [customTitle, setCustomTitle] = useState('');
    const [showAddMenu, setShowAddMenu] = useState(false);
    const [draggingIdx, setDraggingIdx] = useState(null);
    const [dragOverIdx, setDragOverIdx] = useState(null);

    const sectionLabels = {
        personalInfo: '👤 Contact Info',
        summary: '📝 Professional Summary',
        skills: '🛠️ Core Skills',
        experience: '💼 Work Experience',
        projects: '🚀 Key Projects',
        education: '🎓 Education',
        certifications: '📜 Certifications',
        achievements: '🏆 Achievements'
    };

    const handleMove = (index, direction) => {
        const newOrder = [...sectionsOrder];
        const targetIndex = index + direction;
        
        if (targetIndex < 0 || targetIndex >= newOrder.length) return;
        
        const temp = newOrder[index];
        newOrder[index] = newOrder[targetIndex];
        newOrder[targetIndex] = temp;
        
        onReorderSections(newOrder);
    };

    // Drag and drop handlers
    const handleDragStart = (e, index) => {
        setDraggingIdx(index);
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('text/plain', index.toString());
    };

    const handleDragOver = (e, index) => {
        e.preventDefault();
        e.dataTransfer.dropEffect = 'move';
        if (dragOverIdx !== index) {
            setDragOverIdx(index);
        }
    };

    const handleDrop = (e, targetIdx) => {
        e.preventDefault();
        if (draggingIdx === null || draggingIdx === targetIdx) {
            setDraggingIdx(null);
            setDragOverIdx(null);
            return;
        }

        const newOrder = [...sectionsOrder];
        const [movedItem] = newOrder.splice(draggingIdx, 1);
        newOrder.splice(targetIdx, 0, movedItem);

        onReorderSections(newOrder);
        setDraggingIdx(null);
        setDragOverIdx(null);
    };

    const handleDragEnd = () => {
        setDraggingIdx(null);
        setDragOverIdx(null);
    };

    const handleCreateCustom = (e) => {
        e.preventDefault();
        if (!customTitle.trim()) return;
        
        const safeId = 'custom_' + customTitle.trim().toLowerCase().replace(/[^a-z0-9]/g, '_');
        onAddSection(safeId, customTitle.trim());
        setCustomTitle('');
        setShowAddMenu(false);
    };

    return (
        <div className="sections-panel glass-card">
            <div className="sections-header-row">
                <h3 style={{ fontSize: '1.1rem', margin: 0 }}>Resume Sections</h3>
                <span className="drag-hint">Drag ⋮⋮ to reorder</span>
            </div>
            
            <div className="section-list" style={{ marginTop: '15px' }}>
                {sectionsOrder.map((sectionId, idx) => {
                    const isVisible = visibleSections[sectionId] !== false;
                    const label = sectionLabels[sectionId] || `✨ ${sectionId.replace('custom_', '').toUpperCase()}`;
                    const isBeingDragged = draggingIdx === idx;
                    const isTargeted = dragOverIdx === idx;
                    
                    return (
                        <div 
                            key={sectionId} 
                            draggable
                            onDragStart={(e) => handleDragStart(e, idx)}
                            onDragOver={(e) => handleDragOver(e, idx)}
                            onDrop={(e) => handleDrop(e, idx)}
                            onDragEnd={handleDragEnd}
                            className={`section-item-row ${isVisible ? 'visible' : 'hidden'} ${isBeingDragged ? 'is-dragging' : ''} ${isTargeted ? 'is-targeted' : ''}`}
                        >
                            <div className="drag-handle" title="Drag to reorder">
                                ⋮⋮
                            </div>

                            <div className="section-info">
                                <input 
                                    type="checkbox" 
                                    id={`check-${sectionId}`} 
                                    checked={isVisible}
                                    onChange={() => onToggleSection(sectionId)}
                                />
                                <label htmlFor={`check-${sectionId}`}>{label}</label>
                            </div>
                            
                            <div className="section-reorder-controls">
                                <button 
                                    disabled={idx === 0} 
                                    onClick={() => handleMove(idx, -1)}
                                    title="Move Up"
                                    className="reorder-btn"
                                >
                                    ▲
                                </button>
                                <button 
                                    disabled={idx === sectionsOrder.length - 1} 
                                    onClick={() => handleMove(idx, 1)}
                                    title="Move Down"
                                    className="reorder-btn"
                                >
                                    ▼
                                </button>
                            </div>
                        </div>
                    );
                })}
            </div>

            <div className="add-section-wrapper" style={{ marginTop: '20px' }}>
                {!showAddMenu ? (
                    <button className="btn btn-secondary" style={{ width: '100%', fontSize: '0.85rem' }} onClick={() => setShowAddMenu(true)}>
                        + Add Custom Section
                    </button>
                ) : (
                    <form onSubmit={handleCreateCustom} className="custom-section-form">
                        <input 
                            type="text" 
                            placeholder="Section Title (e.g. Languages)" 
                            value={customTitle} 
                            onChange={(e) => setCustomTitle(e.target.value)}
                            style={{ marginBottom: '10px', fontSize: '0.85rem' }}
                            required
                        />
                        <div style={{ display: 'flex', gap: '8px' }}>
                            <button type="submit" className="btn btn-primary" style={{ flex: 1, padding: '6px', fontSize: '0.8rem' }}>
                                Add
                            </button>
                            <button type="button" className="btn btn-secondary" style={{ flex: 1, padding: '6px', fontSize: '0.8rem' }} onClick={() => setShowAddMenu(false)}>
                                Cancel
                            </button>
                        </div>
                    </form>
                )}
            </div>

            <style dangerouslySetInnerHTML={{
                __html: `
                .sections-panel {
                    padding: 1.5rem !important;
                    position: sticky;
                    top: 20px;
                }
                .sections-header-row {
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                }
                .drag-hint {
                    font-size: 0.72rem;
                    color: var(--text-secondary);
                }
                .section-list {
                    display: flex;
                    flex-direction: column;
                    gap: 8px;
                }
                .section-item-row {
                    display: flex;
                    align-items: center;
                    padding: 8px 10px;
                    border-radius: 8px;
                    background: rgba(255, 255, 255, 0.03);
                    border: 1px solid rgba(255, 255, 255, 0.05);
                    transition: all 0.2s;
                    cursor: grab;
                }
                .section-item-row:active {
                    cursor: grabbing;
                }
                .section-item-row.is-dragging {
                    opacity: 0.4;
                    background: rgba(99, 102, 241, 0.1);
                    border-color: var(--accent);
                }
                .section-item-row.is-targeted {
                    border-color: var(--accent);
                    background: rgba(99, 102, 241, 0.15);
                    transform: scale(1.02);
                }
                .section-item-row.hidden {
                    opacity: 0.4;
                    background: rgba(0, 0, 0, 0.1);
                }
                .drag-handle {
                    color: var(--text-secondary);
                    margin-right: 8px;
                    font-size: 0.9rem;
                    user-select: none;
                    cursor: grab;
                }
                .drag-handle:hover {
                    color: white;
                }
                .section-info {
                    display: flex;
                    align-items: center;
                    gap: 8px;
                    flex: 1;
                }
                .section-info input[type="checkbox"] {
                    cursor: pointer;
                    width: 14px;
                    height: 14px;
                }
                .section-info label {
                    margin: 0;
                    font-size: 0.85rem;
                    color: white;
                    cursor: pointer;
                    font-weight: 500;
                }
                .section-reorder-controls {
                    display: flex;
                    gap: 3px;
                }
                .reorder-btn {
                    background: none;
                    border: none;
                    color: var(--text-secondary);
                    cursor: pointer;
                    font-size: 0.65rem;
                    padding: 3px 5px;
                    border-radius: 4px;
                    transition: all 0.1s;
                }
                .reorder-btn:hover:not(:disabled) {
                    color: white;
                    background: rgba(255, 255, 255, 0.1);
                }
                .reorder-btn:disabled {
                    opacity: 0.2;
                    cursor: not-allowed;
                }
                .custom-section-form input {
                    background: rgba(255, 255, 255, 0.05);
                    border: 1px solid rgba(255, 255, 255, 0.1);
                    color: white;
                    padding: 8px;
                    border-radius: 6px;
                    width: 100%;
                    outline: none;
                }
                .custom-section-form input:focus {
                    border-color: var(--accent);
                }
                @media print {
                    .sections-panel {
                        display: none !important;
                    }
                }
            `}} />
        </div>
    );
};

export default SectionsPanel;
