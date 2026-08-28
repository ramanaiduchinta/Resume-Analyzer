import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../utils/api';
import { useAuth } from '@clerk/clerk-react';

// Import modular editor components
import Toolbar from '../components/editor/Toolbar';
import SectionsPanel from '../components/editor/SectionsPanel';
import ResumeCanvas from '../components/editor/ResumeCanvas';
import JobOptimizerPanel from '../components/editor/JobOptimizerPanel';
import AISuggestionModal from '../components/editor/AISuggestionModal';

const ResumeDetails = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const { getToken, isLoaded, isSignedIn } = useAuth();

    // Editor Core State
    const [resumeData, setResumeData] = useState(null);
    const [docTitle, setDocTitle] = useState('');
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    // Sidebars State
    const [showLeftSidebar, setShowLeftSidebar] = useState(true);
    const [showRightSidebar, setShowRightSidebar] = useState(true);

    // Save States
    const [saveStatus, setSaveStatus] = useState('Saved');
    const [lastSaved, setLastSaved] = useState('');
    const isFirstLoad = useRef(true);

    // Undo/Redo Stacks (Capped at 20)
    const [undoStack, setUndoStack] = useState([]);
    const [redoStack, setRedoStack] = useState([]);

    // AI Rewrite Modal State
    const [aiModal, setAiModal] = useState({
        isOpen: false,
        currentText: '',
        context: '',
        applyCallback: null
    });

    // Load Resume Data
    useEffect(() => {
        if (!isLoaded) return;
        if (!isSignedIn) {
            setLoading(false);
            return;
        }

        const fetchResume = async () => {
            try {
                const token = await getToken();
                if (!token) return;
                const res = await api.get(`/resume/${id}`, {
                    headers: { Authorization: `Bearer ${token}` }
                });
                
                setResumeData(res.data.resumeData || {});
                setDocTitle(res.data.title || 'Untitled Resume');
                
                // Initialize default visible sections if not saved
                if (!res.data.resumeData?.visibleSections) {
                    setResumeData(prev => ({
                        ...prev,
                        visibleSections: {
                            personalInfo: true,
                            summary: true,
                            skills: true,
                            experience: true,
                            projects: true,
                            education: true,
                            certifications: true,
                            achievements: true
                        }
                    }));
                }

                setLoading(false);
            } catch (err) {
                console.error(err);
                setError('Failed to load resume details. Mismatch ownership or server error.');
                setLoading(false);
            }
        };
        fetchResume();
    }, [id, getToken, isLoaded, isSignedIn]);

    // Autosave Debounce (1.5s delay)
    useEffect(() => {
        if (!resumeData || loading) return;
        
        if (isFirstLoad.current) {
            isFirstLoad.current = false;
            return;
        }
        
        setSaveStatus('Saving...');
        const delayDebounceFn = setTimeout(async () => {
            try {
                const token = await getToken();
                await api.put(`/resume/${id}`, {
                    title: docTitle,
                    resumeData: resumeData
                }, {
                    headers: { Authorization: `Bearer ${token}` }
                });
                setSaveStatus('Saved');
                const now = new Date();
                setLastSaved(`Last saved at ${now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}`);
            } catch (err) {
                console.error("Autosave error:", err);
                setSaveStatus('Failed');
            }
        }, 1500);

        return () => clearTimeout(delayDebounceFn);
    }, [resumeData, docTitle, id, getToken, loading]);

    // Keyboard Shortcuts for Undo/Redo (Ctrl+Z / Ctrl+Y)
    useEffect(() => {
        const handleKeyDown = (e) => {
            if ((e.ctrlKey || e.metaKey) && e.key === 'z') {
                e.preventDefault();
                handleUndo();
            }
            if ((e.ctrlKey || e.metaKey) && e.key === 'y') {
                e.preventDefault();
                handleRedo();
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [resumeData, undoStack, redoStack]);

    // History Snapshots management
    const pushToHistory = (currentState) => {
        setUndoStack(prev => {
            const nextStack = [...prev, JSON.stringify(currentState)];
            if (nextStack.length > 20) {
                nextStack.shift();
            }
            return nextStack;
        });
        setRedoStack([]);
    };

    const handleUndo = () => {
        if (undoStack.length === 0) return;
        const prevStr = undoStack[undoStack.length - 1];
        setUndoStack(prev => prev.slice(0, -1));
        setRedoStack(prev => [...prev, JSON.stringify(resumeData)]);
        setResumeData(JSON.parse(prevStr));
    };

    const handleRedo = () => {
        if (redoStack.length === 0) return;
        const nextStr = redoStack[redoStack.length - 1];
        setRedoStack(prev => prev.slice(0, -1));
        setUndoStack(prev => [...prev, JSON.stringify(resumeData)]);
        setResumeData(JSON.parse(nextStr));
    };

    // Update resumeData with undo registration
    const handleUpdateResumeData = (newData) => {
        pushToHistory(resumeData);
        setResumeData(newData);
    };

    // Manual Save / Retry
    const handleManualSave = async () => {
        setSaveStatus('Saving...');
        try {
            const token = await getToken();
            await api.put(`/resume/${id}`, {
                title: docTitle,
                resumeData: resumeData
            }, {
                headers: { Authorization: `Bearer ${token}` }
            });
            setSaveStatus('Saved');
            const now = new Date();
            setLastSaved(`Last saved at ${now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}`);
        } catch (err) {
            console.error(err);
            setSaveStatus('Failed');
        }
    };

    // Delete Resume Record
    const handleDelete = async () => {
        if (window.confirm('Are you sure you want to delete this resume? This cannot be undone.')) {
            try {
                const token = await getToken();
                await api.delete(`/resume/${id}`, {
                    headers: { Authorization: `Bearer ${token}` }
                });
                navigate('/dashboard');
            } catch (err) {
                console.error(err);
                alert('Failed to delete resume.');
            }
        }
    };

    // Layout Formatting Updates
    const handleFormattingChange = (newFormatting) => {
        handleUpdateResumeData({
            ...resumeData,
            formatting: newFormatting
        });
    };

    // Reorder Section ordering
    const handleReorderSections = (newOrder) => {
        handleUpdateResumeData({
            ...resumeData,
            sectionsOrder: newOrder
        });
    };

    // Toggle Section visibility
    const handleToggleSection = (sectionId) => {
        const currentVisibility = resumeData.visibleSections || {};
        handleUpdateResumeData({
            ...resumeData,
            visibleSections: {
                ...currentVisibility,
                [sectionId]: currentVisibility[sectionId] === false ? true : false
            }
        });
    };

    // Add Custom Section
    const handleAddSection = (safeId, title) => {
        const currentVisibility = resumeData.visibleSections || {};
        handleUpdateResumeData({
            ...resumeData,
            sectionsOrder: [...(resumeData.sectionsOrder || []), safeId],
            visibleSections: {
                ...currentVisibility,
                [safeId]: true
            },
            [safeId]: '' // Default blank content
        });
    };

    // AI Job Analyzer Sync
    const handleUpdateJobAnalysis = (jobDescription, jobAnalysis) => {
        pushToHistory(resumeData);
        // We sync the resume data if analysis changes (updating score)
        setResumeData(prev => ({
            ...prev,
            jobDescription,
            jobAnalysis
        }));
    };

    // Optimizer Suggestions Apply functions
    const handleAddSkillSuggestion = (skillName) => {
        const currentSkills = resumeData.skills || [];
        if (currentSkills.map(s => s.toLowerCase()).includes(skillName.toLowerCase())) {
            alert(`"${skillName}" is already in your core skills!`);
            return;
        }
        handleUpdateResumeData({
            ...resumeData,
            skills: [...currentSkills, skillName]
        });
    };

    const handleApplyBulletSuggestion = (targetId, suggestedText) => {
        // Experience / Projects bullet updates
        const updatedExp = (resumeData.experience || []).map(exp => {
            if (exp.id === targetId) {
                return { ...exp, description: suggestedText };
            }
            return exp;
        });

        const updatedProj = (resumeData.projects || []).map(proj => {
            if (proj.id === targetId) {
                return { ...proj, description: suggestedText };
            }
            return proj;
        });

        handleUpdateResumeData({
            ...resumeData,
            experience: updatedExp,
            projects: updatedProj
        });
    };

    // Trigger Rewrite suggestion modal
    const handleTriggerAIRewrite = (currentText, contextLabel, applyCallback, initialMode = 'star') => {
        setAiModal({
            isOpen: true,
            currentText,
            context: contextLabel,
            mode: initialMode,
            applyCallback: (improvedText) => {
                pushToHistory(resumeData);
                applyCallback(improvedText);
                setAiModal(prev => ({ ...prev, isOpen: false }));
            }
        });
    };

    // Print Native A4 PDF
    const handlePrintPDF = () => {
        window.print();
    };

    if (loading) return <div className="loading-workspace">Loading workspace environment...</div>;
    if (error) return <div className="error-workspace">{error}</div>;

    const visibleSections = resumeData.visibleSections || {};

    return (
        <div className="workspace-page">
            
            {/* Header controls bar */}
            <header className="workspace-header glass-card">
                <div className="left-controls">
                    <button className="btn-back" onClick={() => navigate('/dashboard')}>
                        ←
                    </button>
                    <input 
                        type="text" 
                        className="doc-title-input" 
                        value={docTitle} 
                        onChange={(e) => setDocTitle(e.target.value)}
                        placeholder="Untitled Resume"
                    />
                    <div className="save-indicator">
                        {saveStatus === 'Saving...' && <span className="saving">⚡ Autosaving...</span>}
                        {saveStatus === 'Saved' && <span className="saved">✓ Saved to cloud</span>}
                        {saveStatus === 'Failed' && (
                            <span className="failed" onClick={handleManualSave}>
                                ⚠ Save failed - click to retry
                            </span>
                        )}
                        <span className="last-saved-time">{lastSaved}</span>
                    </div>
                </div>

                <div className="right-controls">
                    <div className="history-controls">
                        <button 
                            disabled={undoStack.length === 0} 
                            onClick={handleUndo}
                            title="Undo (Ctrl+Z)"
                            className="history-btn"
                        >
                            ↩ Undo
                        </button>
                        <button 
                            disabled={redoStack.length === 0} 
                            onClick={handleRedo}
                            title="Redo (Ctrl+Y)"
                            className="history-btn"
                        >
                            ↪ Redo
                        </button>
                    </div>
                    
                    <button className="btn btn-secondary" onClick={handlePrintPDF}>
                        🖨️ Export PDF
                    </button>
                    <button className="btn delete-btn" onClick={handleDelete}>
                        🗑️ Delete
                    </button>
                </div>
            </header>

            {/* Sidebar toggle buttons */}
            <div className="sidebar-toggles">
                <button 
                    className={`toggle-btn ${showLeftSidebar ? 'active' : ''}`}
                    onClick={() => setShowLeftSidebar(!showLeftSidebar)}
                >
                    📁 {showLeftSidebar ? 'Hide Sections' : 'Show Sections'}
                </button>
                <button 
                    className={`toggle-btn ${showRightSidebar ? 'active' : ''}`}
                    onClick={() => setShowRightSidebar(!showRightSidebar)}
                >
                    🎯 {showRightSidebar ? 'Hide Optimizer' : 'Show Optimizer'}
                </button>
            </div>

            {/* Main workspace layout */}
            <div className="workspace-layout">
                
                {/* Left side: Sections control */}
                {showLeftSidebar && (
                    <aside className="workspace-sidebar left-sidebar">
                        <SectionsPanel 
                            sectionsOrder={resumeData.sectionsOrder || []}
                            visibleSections={visibleSections}
                            onToggleSection={handleToggleSection}
                            onReorderSections={handleReorderSections}
                            onAddSection={handleAddSection}
                        />
                    </aside>
                )}

                {/* Center: A4 Document Canvas & Formatting Toolbar */}
                <main className="workspace-canvas-area">
                    <Toolbar 
                        formatting={resumeData.formatting || {}}
                        onChangeFormatting={handleFormattingChange}
                    />
                    <ResumeCanvas 
                        resumeData={resumeData}
                        visibleSections={visibleSections}
                        onChangeData={handleUpdateResumeData}
                        onTriggerAIRewrite={handleTriggerAIRewrite}
                    />
                </main>

                {/* Right side: Job Optimiser details */}
                {showRightSidebar && (
                    <aside className="workspace-sidebar right-sidebar">
                        <JobOptimizerPanel 
                            resumeId={id}
                            jobDescription={resumeData.jobDescription || ''}
                            jobAnalysis={resumeData.jobAnalysis || {}}
                            onUpdateAnalysis={handleUpdateJobAnalysis}
                            onApplyBulletSuggestion={handleApplyBulletSuggestion}
                            onAddSkillSuggestion={handleAddSkillSuggestion}
                        />
                    </aside>
                )}

            </div>

            {/* AI suggestion Modal */}
            <AISuggestionModal 
                isOpen={aiModal.isOpen}
                onClose={() => setAiModal(prev => ({ ...prev, isOpen: false }))}
                currentText={aiModal.currentText}
                context={aiModal.context}
                initialMode={aiModal.mode || 'star'}
                onApply={aiModal.applyCallback}
            />

            <style dangerouslySetInnerHTML={{
                __html: `
                .workspace-page {
                    padding: 20px;
                    background: var(--background);
                    min-height: calc(100vh - 70px);
                    color: white;
                }
                .loading-workspace, .error-workspace {
                    padding: 100px 0;
                    text-align: center;
                    font-size: 1.2rem;
                }
                .error-workspace {
                    color: var(--danger);
                }
                .workspace-header {
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    padding: 12px 20px !important;
                    margin-bottom: 20px;
                    border-radius: 8px !important;
                }
                .left-controls, .right-controls {
                    display: flex;
                    align-items: center;
                    gap: 15px;
                }
                .btn-back {
                    background: rgba(255, 255, 255, 0.05);
                    border: 1px solid rgba(255, 255, 255, 0.1);
                    color: white;
                    width: 32px;
                    height: 32px;
                    border-radius: 50%;
                    cursor: pointer;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    font-size: 1.1rem;
                    transition: all 0.2s;
                }
                .btn-back:hover {
                    background: rgba(255, 255, 255, 0.1);
                }
                .doc-title-input {
                    background: transparent;
                    border: none;
                    color: white;
                    font-size: 1.25rem;
                    font-weight: 700;
                    outline: none;
                    width: 200px;
                    border-bottom: 1px dashed rgba(255, 255, 255, 0.2);
                    padding: 2px 4px;
                }
                .doc-title-input:focus {
                    border-bottom-color: var(--accent);
                }
                .save-indicator {
                    display: flex;
                    flex-direction: column;
                    font-size: 0.75rem;
                    line-height: 1.2;
                }
                .save-indicator .saving {
                    color: var(--warning);
                }
                .save-indicator .saved {
                    color: var(--success);
                }
                .save-indicator .failed {
                    color: var(--danger);
                    cursor: pointer;
                    text-decoration: underline;
                }
                .save-indicator .last-saved-time {
                    color: var(--text-secondary);
                }
                .history-controls {
                    display: flex;
                    gap: 6px;
                }
                .history-btn {
                    background: rgba(255, 255, 255, 0.05);
                    border: 1px solid rgba(255, 255, 255, 0.1);
                    color: white;
                    padding: 6px 12px;
                    border-radius: 6px;
                    font-size: 0.8rem;
                    cursor: pointer;
                    transition: all 0.2s;
                }
                .history-btn:hover:not(:disabled) {
                    background: rgba(255, 255, 255, 0.1);
                }
                .history-btn:disabled {
                    opacity: 0.3;
                    cursor: not-allowed;
                }
                .delete-btn {
                    background: rgba(239, 68, 68, 0.1);
                    border: 1px solid rgba(239, 68, 68, 0.2);
                    color: #f87171;
                }
                .delete-btn:hover {
                    background: rgba(239, 68, 68, 0.2);
                }

                .sidebar-toggles {
                    display: flex;
                    gap: 10px;
                    margin-bottom: 15px;
                }
                .toggle-btn {
                    background: #1a1a1a;
                    border: 1px solid rgba(255, 255, 255, 0.08);
                    color: var(--text-secondary);
                    padding: 6px 12px;
                    border-radius: 6px;
                    font-size: 0.8rem;
                    cursor: pointer;
                    font-weight: 500;
                    transition: all 0.2s;
                }
                .toggle-btn.active {
                    background: rgba(255, 255, 255, 0.05);
                    color: white;
                    border-color: rgba(255, 255, 255, 0.2);
                }

                .workspace-layout {
                    display: grid;
                    grid-template-columns: 280px 1fr 340px;
                    gap: 20px;
                    align-items: flex-start;
                }
                .workspace-sidebar {
                    height: calc(100vh - 200px);
                    overflow-y: auto;
                }
                .workspace-canvas-area {
                    max-height: calc(100vh - 200px);
                    overflow-y: auto;
                    display: flex;
                    flex-direction: column;
                    align-items: center;
                }

                /* Layout adaptions when sidebars are closed */
                @media (max-width: 1200px) {
                    .workspace-layout {
                        grid-template-columns: 1fr;
                    }
                    .workspace-sidebar {
                        height: auto;
                    }
                }
                
                /* Print Formatting overrides */
                @media print {
                    body, .workspace-page, #root {
                        background: white !important;
                        color: black !important;
                        padding: 0 !important;
                        margin: 0 !important;
                    }
                    .workspace-header, .sidebar-toggles, .workspace-sidebar, .editor-toolbar {
                        display: none !important;
                    }
                    .workspace-layout {
                        display: block !important;
                        grid-template-columns: 1fr !important;
                    }
                    .workspace-canvas-area {
                        max-height: none !important;
                        overflow-y: visible !important;
                        width: 100% !important;
                        display: block !important;
                    }
                }
            `}} />
        </div>
    );
};

export default ResumeDetails;
