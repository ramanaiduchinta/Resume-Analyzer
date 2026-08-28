import React, { useState, useEffect } from 'react';
import api from '../../utils/api';
import { useAuth } from '@clerk/clerk-react';

const AISuggestionModal = ({ isOpen, onClose, currentText, context, initialMode = 'star', onApply }) => {
    const { getToken } = useAuth();
    const [mode, setMode] = useState(initialMode);
    const [suggestedText, setSuggestedText] = useState('');
    const [starBreakdown, setStarBreakdown] = useState(null);
    const [powerVerbs, setPowerVerbs] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    const modes = [
        { id: 'star', label: '⭐ STAR Method', desc: 'Situation, Task, Action & Result' },
        { id: 'metrics', label: '📈 Add Metrics', desc: 'Quantify impact & scale' },
        { id: 'action_verbs', label: '⚡ Power Verbs', desc: 'Dynamic executive phrasing' },
        { id: 'general', label: '✨ ATS Polish', desc: 'Clear, concise professional phrasing' }
    ];

    useEffect(() => {
        if (isOpen && currentText) {
            fetchSuggestion(mode);
        } else {
            setSuggestedText('');
            setStarBreakdown(null);
            setPowerVerbs([]);
            setError('');
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [isOpen, currentText]);

    const fetchSuggestion = async (selectedMode) => {
        setLoading(true);
        setError('');
        try {
            const token = await getToken();
            const res = await api.post('/resume/improve-text', {
                text: currentText,
                context: context,
                mode: selectedMode
            }, {
                headers: { Authorization: `Bearer ${token}` }
            });
            setSuggestedText(res.data.improvedText || '');
            setStarBreakdown(res.data.starBreakdown || null);
            setPowerVerbs(res.data.powerVerbsUsed || []);
        } catch (err) {
            console.error(err);
            setError('Failed to fetch AI improvement. Please check your Gemini API key or connection.');
        } finally {
            setLoading(false);
        }
    };

    const handleModeSwitch = (newMode) => {
        setMode(newMode);
        fetchSuggestion(newMode);
    };

    if (!isOpen) return null;

    return (
        <div className="ai-modal-overlay">
            <div className="ai-modal-content glass-card">
                <div className="ai-modal-header">
                    <div>
                        <h3>⚡ AI Resume Enhancer</h3>
                        <span className="context-tag">{context || 'Bullet Point Optimizer'}</span>
                    </div>
                    <button className="close-btn" onClick={onClose}>×</button>
                </div>

                {/* Mode Selector Tabs */}
                <div className="ai-modes-tabs">
                    {modes.map(m => (
                        <button
                            key={m.id}
                            className={`mode-tab-btn ${mode === m.id ? 'active' : ''}`}
                            onClick={() => handleModeSwitch(m.id)}
                            disabled={loading}
                        >
                            <span className="mode-tab-title">{m.label}</span>
                            <span className="mode-tab-desc">{m.desc}</span>
                        </button>
                    ))}
                </div>

                {loading ? (
                    <div className="ai-modal-loading">
                        <div className="spinner"></div>
                        <p>Generating optimized {mode.toUpperCase()} text with Gemini AI...</p>
                    </div>
                ) : error ? (
                    <div className="ai-modal-error">
                        <p>{error}</p>
                        <button className="btn btn-secondary" onClick={() => fetchSuggestion(mode)}>Retry</button>
                    </div>
                ) : (
                    <div className="ai-modal-body">
                        <div className="split-view">
                            <div className="text-pane current-pane">
                                <span className="pane-label">Current Version</span>
                                <div className="text-box">{currentText}</div>
                            </div>
                            <div className="text-pane suggested-pane">
                                <span className="pane-label">Refined Version ({modes.find(m => m.id === mode)?.label})</span>
                                <textarea 
                                    className="text-box highlighted editable" 
                                    value={suggestedText}
                                    onChange={(e) => setSuggestedText(e.target.value)}
                                    rows={5}
                                />
                            </div>
                        </div>

                        {/* STAR Framework Breakdown UI */}
                        {mode === 'star' && starBreakdown && (
                            <div className="star-breakdown-card">
                                <h4>⭐ STAR Breakdown</h4>
                                <div className="star-grid">
                                    <div className="star-item">
                                        <strong>Situation & Task:</strong>
                                        <p>{starBreakdown.situationTask || 'Targeted background challenge.'}</p>
                                    </div>
                                    <div className="star-item">
                                        <strong>Action:</strong>
                                        <p>{starBreakdown.action || 'Applied specific technical solutions.'}</p>
                                    </div>
                                    <div className="star-item">
                                        <strong>Result:</strong>
                                        <p>{starBreakdown.result || 'Achieved positive impact.'}</p>
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* Power Verbs Badge List */}
                        {powerVerbs && powerVerbs.length > 0 && (
                            <div className="power-verbs-row">
                                <span className="verbs-label">Power Verbs:</span>
                                {powerVerbs.map(v => (
                                    <span key={v} className="verb-badge">{v}</span>
                                ))}
                            </div>
                        )}

                        <div className="ai-modal-actions">
                            <button className="btn btn-primary" onClick={() => onApply(suggestedText)}>
                                Apply Refinement
                            </button>
                            <button className="btn btn-secondary" onClick={onClose}>
                                Keep Original
                            </button>
                        </div>
                    </div>
                )}
            </div>

            <style dangerouslySetInnerHTML={{
                __html: `
                .ai-modal-overlay {
                    position: fixed;
                    top: 0;
                    left: 0;
                    right: 0;
                    bottom: 0;
                    background: rgba(0,0,0,0.75);
                    backdrop-filter: blur(5px);
                    z-index: 1000;
                    display: flex;
                    justify-content: center;
                    align-items: center;
                }
                .ai-modal-content {
                    width: 92%;
                    max-width: 780px;
                    max-height: 90vh;
                    overflow-y: auto;
                    padding: 1.5rem !important;
                    background: #141414 !important;
                    border: 1px solid rgba(255,255,255,0.12) !important;
                    border-radius: 12px !important;
                }
                .ai-modal-header {
                    display: flex;
                    justify-content: space-between;
                    align-items: flex-start;
                    margin-bottom: 1.25rem;
                }
                .ai-modal-header h3 {
                    margin: 0;
                    font-size: 1.3rem;
                    color: white;
                }
                .context-tag {
                    display: inline-block;
                    font-size: 0.75rem;
                    color: var(--text-secondary);
                    margin-top: 2px;
                }
                .ai-modes-tabs {
                    display: grid;
                    grid-template-columns: repeat(4, 1fr);
                    gap: 8px;
                    margin-bottom: 1.25rem;
                }
                .mode-tab-btn {
                    background: rgba(255,255,255,0.03);
                    border: 1px solid rgba(255,255,255,0.08);
                    border-radius: 8px;
                    padding: 8px 6px;
                    display: flex;
                    flex-direction: column;
                    align-items: center;
                    cursor: pointer;
                    transition: all 0.2s;
                    color: #d1d5db;
                }
                .mode-tab-btn:hover:not(:disabled) {
                    background: rgba(255,255,255,0.08);
                    border-color: rgba(255,255,255,0.2);
                }
                .mode-tab-btn.active {
                    background: rgba(99, 102, 241, 0.15);
                    border-color: var(--accent);
                    color: white;
                }
                .mode-tab-title {
                    font-size: 0.8rem;
                    font-weight: 600;
                    margin-bottom: 2px;
                }
                .mode-tab-desc {
                    font-size: 0.65rem;
                    color: var(--text-secondary);
                    text-align: center;
                }
                .close-btn {
                    background: none;
                    border: none;
                    color: var(--text-secondary);
                    font-size: 1.5rem;
                    cursor: pointer;
                }
                .close-btn:hover {
                    color: white;
                }
                .ai-modal-loading {
                    display: flex;
                    flex-direction: column;
                    align-items: center;
                    justify-content: center;
                    padding: 40px 0;
                }
                .spinner {
                    border: 3px solid rgba(255,255,255,0.05);
                    width: 40px;
                    height: 40px;
                    border-radius: 50%;
                    border-left-color: var(--accent);
                    animation: spin 1s linear infinite;
                    margin-bottom: 15px;
                }
                @keyframes spin {
                    0% { transform: rotate(0deg); }
                    100% { transform: rotate(360deg); }
                }
                .ai-modal-error {
                    text-align: center;
                    padding: 20px 0;
                }
                .ai-modal-error p {
                    color: var(--danger);
                    margin-bottom: 15px;
                }
                .split-view {
                    display: grid;
                    grid-template-columns: 1fr 1fr;
                    gap: 16px;
                    margin-bottom: 1.25rem;
                }
                .text-pane {
                    display: flex;
                    flex-direction: column;
                    gap: 6px;
                }
                .pane-label {
                    font-size: 0.72rem;
                    color: var(--text-secondary);
                    text-transform: uppercase;
                    font-weight: 600;
                    letter-spacing: 0.05em;
                }
                .text-box {
                    background: rgba(255,255,255,0.02);
                    border: 1px solid rgba(255,255,255,0.06);
                    padding: 12px;
                    border-radius: 8px;
                    font-size: 0.88rem;
                    line-height: 1.6;
                    min-height: 110px;
                    white-space: pre-wrap;
                    color: #d1d5db;
                }
                .text-box.highlighted {
                    background: rgba(99, 102, 241, 0.06);
                    border-color: rgba(99, 102, 241, 0.3);
                    color: #fff;
                }
                .text-box.editable {
                    width: 100%;
                    resize: vertical;
                    outline: none;
                    font-family: inherit;
                }
                .text-box.editable:focus {
                    border-color: var(--accent);
                }
                .star-breakdown-card {
                    background: rgba(255, 255, 255, 0.02);
                    border: 1px solid rgba(255, 255, 255, 0.08);
                    border-radius: 8px;
                    padding: 12px;
                    margin-bottom: 1.25rem;
                }
                .star-breakdown-card h4 {
                    margin: 0 0 8px 0;
                    font-size: 0.85rem;
                    color: var(--accent);
                }
                .star-grid {
                    display: grid;
                    grid-template-columns: 1fr 1fr 1fr;
                    gap: 10px;
                }
                .star-item {
                    font-size: 0.78rem;
                    background: rgba(0, 0, 0, 0.2);
                    padding: 8px;
                    border-radius: 6px;
                }
                .star-item strong {
                    display: block;
                    color: #93c5fd;
                    margin-bottom: 4px;
                }
                .star-item p {
                    margin: 0;
                    color: #d1d5db;
                    line-height: 1.4;
                }
                .power-verbs-row {
                    display: flex;
                    align-items: center;
                    gap: 8px;
                    flex-wrap: wrap;
                    margin-bottom: 1.25rem;
                }
                .verbs-label {
                    font-size: 0.75rem;
                    color: var(--text-secondary);
                    font-weight: 600;
                }
                .verb-badge {
                    font-size: 0.72rem;
                    background: rgba(99, 102, 241, 0.2);
                    color: #a5b4fc;
                    padding: 2px 8px;
                    border-radius: 12px;
                    border: 1px solid rgba(99, 102, 241, 0.3);
                }
                .ai-modal-actions {
                    display: flex;
                    gap: 12px;
                    justify-content: flex-end;
                }
                @media (max-width: 700px) {
                    .ai-modes-tabs {
                        grid-template-columns: repeat(2, 1fr);
                    }
                    .split-view {
                        grid-template-columns: 1fr;
                    }
                    .star-grid {
                        grid-template-columns: 1fr;
                    }
                }
            `}} />
        </div>
    );
};

export default AISuggestionModal;
