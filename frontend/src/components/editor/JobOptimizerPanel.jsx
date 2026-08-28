import React, { useState } from 'react';
import api from '../../utils/api';
import { useAuth } from '@clerk/clerk-react';

const JobOptimizerPanel = ({ 
    resumeId, 
    jobDescription, 
    jobAnalysis, 
    onUpdateAnalysis, 
    onApplyBulletSuggestion,
    onAddSkillSuggestion
}) => {
    const { getToken } = useAuth();
    const [jdText, setJdText] = useState(jobDescription || '');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    const handleAnalyze = async () => {
        if (!jdText.trim()) {
            setError('Please paste a Job Description first.');
            return;
        }

        setLoading(true);
        setError('');

        try {
            const token = await getToken();
            const res = await api.post(`/resume/${resumeId}/analyze-job`, {
                jobDescription: jdText
            }, {
                headers: { Authorization: `Bearer ${token}` }
            });
            onUpdateAnalysis(jdText, res.data);
        } catch (err) {
            console.error(err);
            setError(err.response?.data?.msg || 'Error analyzing job description. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    const hasAnalysis = jobAnalysis && jobAnalysis.matchScore !== undefined;

    return (
        <div className="job-optimizer-panel glass-card">
            <h3 style={{ fontSize: '1.1rem', marginBottom: '1rem' }}>🎯 Job Description Optimizer</h3>
            
            <div className="form-group" style={{ marginBottom: '15px' }}>
                <label>Target Job Description</label>
                <textarea 
                    placeholder="Paste the job description here to analyze and match skills..."
                    value={jdText}
                    onChange={(e) => setJdText(e.target.value)}
                    rows={6}
                    style={{ fontSize: '0.85rem', resize: 'vertical' }}
                />
            </div>

            {error && <div className="optimizer-error">{error}</div>}

            <button 
                className="btn btn-primary" 
                onClick={handleAnalyze} 
                disabled={loading}
                style={{ width: '100%', marginBottom: '20px' }}
            >
                {loading ? 'Analyzing Alignment...' : 'Analyze CV Alignment'}
            </button>

            {hasAnalysis && (
                <div className="analysis-results">
                    <div className="score-container">
                        <div className="score-ring">
                            <span className="score-percent">{jobAnalysis.matchScore}%</span>
                            <span className="score-subtitle">Job Match</span>
                        </div>
                    </div>

                    <div className="keywords-section">
                        <h4>Keywords Matching</h4>
                        
                        <div className="keyword-block">
                            <h5>✓ Matched Keywords ({jobAnalysis.keywords?.matched?.length || 0})</h5>
                            <div className="tags-cloud">
                                {jobAnalysis.keywords?.matched?.map(k => (
                                    <span key={k} className="tag tag-matched">{k}</span>
                                ))}
                                {(!jobAnalysis.keywords?.matched || jobAnalysis.keywords.matched.length === 0) && (
                                    <span className="no-tags">No matching keywords.</span>
                                )}
                            </div>
                        </div>

                        <div className="keyword-block" style={{ marginTop: '12px' }}>
                            <h5>⚠ Missing Keywords ({jobAnalysis.keywords?.missing?.length || 0})</h5>
                            <p className="hint">Click a pill to quickly add it to your Core Skills</p>
                            <div className="tags-cloud">
                                {jobAnalysis.keywords?.missing?.map(k => (
                                    <span 
                                        key={k} 
                                        className="tag tag-missing addable" 
                                        onClick={() => onAddSkillSuggestion(k)}
                                        title="Click to add to skills"
                                    >
                                        + {k}
                                    </span>
                                ))}
                                {(!jobAnalysis.keywords?.missing || jobAnalysis.keywords.missing.length === 0) && (
                                    <span className="no-tags">Perfect! No missing keywords.</span>
                                )}
                            </div>
                        </div>
                    </div>

                    <div className="suggestions-section" style={{ marginTop: '20px' }}>
                        <h4>⚡ AI Improvement Suggestions</h4>
                        {jobAnalysis.suggestions && jobAnalysis.suggestions.length > 0 ? (
                            <div className="suggestions-list">
                                {jobAnalysis.suggestions.map((s, idx) => {
                                    if (s.type === 'add_skill') {
                                        return (
                                            <div key={idx} className="suggestion-card">
                                                <div className="s-header">
                                                    <span className="s-type skill-type">Add Skill</span>
                                                    <button 
                                                        className="btn-apply-s"
                                                        onClick={() => onAddSkillSuggestion(s.suggestedText)}
                                                    >
                                                        Add
                                                    </button>
                                                </div>
                                                <p className="s-text">Add <strong>{s.suggestedText}</strong> to your skills list.</p>
                                                <p className="s-rationale">{s.rationale}</p>
                                            </div>
                                        );
                                    } else {
                                        return (
                                            <div key={idx} className="suggestion-card">
                                                <div className="s-header">
                                                    <span className="s-type bullet-type">Optimize Text</span>
                                                    <button 
                                                        className="btn-apply-s"
                                                        onClick={() => onApplyBulletSuggestion(s.targetId, s.suggestedText)}
                                                    >
                                                        Apply
                                                    </button>
                                                </div>
                                                <div className="comparison-box">
                                                    <div className="comparison-row">
                                                        <span className="comp-label">Current:</span>
                                                        <span className="comp-text current">{s.currentText}</span>
                                                    </div>
                                                    <div className="comparison-row" style={{ marginTop: '5px' }}>
                                                        <span className="comp-label">Suggested:</span>
                                                        <span className="comp-text suggested">{s.suggestedText}</span>
                                                    </div>
                                                </div>
                                                <p className="s-rationale" style={{ marginTop: '8px' }}>{s.rationale}</p>
                                            </div>
                                        );
                                    }
                                })}
                            </div>
                        ) : (
                            <p className="no-tags" style={{ padding: '10px' }}>No recommendations. Your CV is well optimized for this role!</p>
                        )}
                    </div>
                </div>
            )}

            <style dangerouslySetInnerHTML={{
                __html: `
                .job-optimizer-panel {
                    padding: 1.5rem !important;
                }
                .optimizer-error {
                    color: var(--danger);
                    background: rgba(239, 68, 68, 0.1);
                    border: 1px solid rgba(239, 68, 68, 0.2);
                    padding: 8px 12px;
                    border-radius: 6px;
                    font-size: 0.8rem;
                    margin-bottom: 12px;
                }
                .score-container {
                    display: flex;
                    justify-content: center;
                    margin-bottom: 20px;
                }
                .score-ring {
                    width: 100px;
                    height: 100px;
                    border-radius: 50%;
                    border: 4px solid var(--accent);
                    display: flex;
                    flex-direction: column;
                    align-items: center;
                    justify-content: center;
                    background: rgba(255,255,255,0.02);
                    box-shadow: 0 4px 10px rgba(0,0,0,0.3);
                }
                .score-percent {
                    font-size: 1.5rem;
                    font-weight: 800;
                    color: white;
                }
                .score-subtitle {
                    font-size: 0.6rem;
                    color: var(--text-secondary);
                    text-transform: uppercase;
                    font-weight: 600;
                }
                .keywords-section h4, .suggestions-section h4 {
                    font-size: 0.9rem;
                    text-transform: uppercase;
                    color: var(--text-secondary);
                    border-bottom: 1px solid rgba(255,255,255,0.05);
                    padding-bottom: 5px;
                    margin-bottom: 10px;
                    letter-spacing: 0.05em;
                }
                .keyword-block h5 {
                    font-size: 0.8rem;
                    color: #fff;
                    margin-bottom: 6px;
                }
                .hint {
                    font-size: 0.7rem;
                    color: var(--text-secondary);
                    margin-bottom: 6px;
                    font-style: italic;
                }
                .tags-cloud {
                    display: flex;
                    flex-wrap: wrap;
                    gap: 6px;
                }
                .tag {
                    font-size: 0.75rem;
                    padding: 3px 8px;
                    border-radius: 4px;
                    font-weight: 500;
                }
                .tag-matched {
                    background: rgba(16, 185, 129, 0.1);
                    color: #34d399;
                    border: 1px solid rgba(16, 185, 129, 0.2);
                }
                .tag-missing {
                    background: rgba(239, 68, 68, 0.1);
                    color: #f87171;
                    border: 1px solid rgba(239, 68, 68, 0.2);
                }
                .tag-missing.addable {
                    cursor: pointer;
                    transition: all 0.1s;
                }
                .tag-missing.addable:hover {
                    background: rgba(16, 185, 129, 0.2);
                    color: #34d399;
                    border-color: rgba(16, 185, 129, 0.4);
                    transform: scale(1.05);
                }
                .no-tags {
                    font-size: 0.8rem;
                    color: var(--text-secondary);
                }
                .suggestions-list {
                    display: flex;
                    flex-direction: column;
                    gap: 12px;
                }
                .suggestion-card {
                    background: rgba(255,255,255,0.02);
                    border: 1px solid rgba(255,255,255,0.05);
                    border-radius: 8px;
                    padding: 10px;
                }
                .s-header {
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    margin-bottom: 6px;
                }
                .s-type {
                    font-size: 0.65rem;
                    padding: 2px 6px;
                    border-radius: 4px;
                    text-transform: uppercase;
                    font-weight: 700;
                }
                .s-type.skill-type {
                    background: rgba(99, 102, 241, 0.15);
                    color: #818cf8;
                }
                .s-type.bullet-type {
                    background: rgba(245, 158, 11, 0.15);
                    color: #fbbf24;
                }
                .btn-apply-s {
                    background: rgba(255,255,255,0.08);
                    border: 1px solid rgba(255,255,255,0.1);
                    color: white;
                    font-size: 0.75rem;
                    padding: 3px 8px;
                    border-radius: 4px;
                    cursor: pointer;
                    font-weight: 600;
                    transition: all 0.1s;
                }
                .btn-apply-s:hover {
                    background: white;
                    color: black;
                }
                .s-text {
                    font-size: 0.8rem;
                    margin-bottom: 4px;
                    color: #e5e7eb;
                }
                .s-rationale {
                    font-size: 0.75rem;
                    color: var(--text-secondary);
                    margin: 0;
                }
                .comparison-box {
                    font-size: 0.78rem;
                    background: rgba(0,0,0,0.2);
                    border-radius: 6px;
                    padding: 8px;
                    border: 1px solid rgba(255,255,255,0.02);
                }
                .comparison-row {
                    display: flex;
                    flex-direction: column;
                }
                .comp-label {
                    font-size: 0.65rem;
                    color: var(--text-secondary);
                    text-transform: uppercase;
                    font-weight: 600;
                }
                .comp-text {
                    line-height: 1.4;
                }
                .comp-text.current {
                    text-decoration: line-through;
                    color: #f87171;
                    opacity: 0.7;
                }
                .comp-text.suggested {
                    color: #34d399;
                    font-weight: 500;
                }
                @media print {
                    .job-optimizer-panel {
                        display: none !important;
                    }
                }
            `}} />
        </div>
    );
};

export default JobOptimizerPanel;
