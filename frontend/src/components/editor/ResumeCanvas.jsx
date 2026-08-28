import React from 'react';

const ResumeCanvas = ({ 
    resumeData, 
    visibleSections = {}, 
    onChangeData,
    onTriggerAIRewrite 
}) => {
    const { 
        personalInfo = {}, 
        summary = '', 
        skills = [], 
        experience = [], 
        projects = [], 
        education = [], 
        certifications = [], 
        achievements = [], 
        sectionsOrder = [], 
        formatting = {} 
    } = resumeData || {};

    const currentTemplate = formatting.template || 'classic';

    const handleFieldChange = (section, field, value) => {
        onChangeData({
            ...resumeData,
            [section]: {
                ...resumeData[section],
                [field]: value
            }
        });
    };

    const handleSummaryChange = (value) => {
        onChangeData({
            ...resumeData,
            summary: value
        });
    };

    const handleSkillChange = (idx, value) => {
        const newSkills = [...skills];
        newSkills[idx] = value;
        onChangeData({ ...resumeData, skills: newSkills });
    };

    const handleAddSkill = () => {
        onChangeData({ ...resumeData, skills: [...skills, 'New Skill'] });
    };

    const handleRemoveSkill = (idx) => {
        const newSkills = skills.filter((_, i) => i !== idx);
        onChangeData({ ...resumeData, skills: newSkills });
    };

    const handleArrayItemChange = (section, itemIdx, field, value) => {
        const updatedArray = [...(resumeData[section] || [])];
        updatedArray[itemIdx] = {
            ...updatedArray[itemIdx],
            [field]: value
        };
        onChangeData({
            ...resumeData,
            [section]: updatedArray
        });
    };

    const handleAddArrayItem = (section, defaultObj) => {
        const updatedArray = [...(resumeData[section] || [])];
        const newId = `${section.substring(0,3)}-${Date.now()}`;
        onChangeData({
            ...resumeData,
            [section]: [...updatedArray, { ...defaultObj, id: newId }]
        });
    };

    const handleRemoveArrayItem = (section, itemIdx) => {
        const updatedArray = (resumeData[section] || []).filter((_, i) => i !== itemIdx);
        onChangeData({
            ...resumeData,
            [section]: updatedArray
        });
    };

    const handleMoveArrayItem = (section, itemIdx, direction) => {
        const updatedArray = [...(resumeData[section] || [])];
        const targetIdx = itemIdx + direction;
        if (targetIdx < 0 || targetIdx >= updatedArray.length) return;

        const temp = updatedArray[itemIdx];
        updatedArray[itemIdx] = updatedArray[targetIdx];
        updatedArray[targetIdx] = temp;

        onChangeData({
            ...resumeData,
            [section]: updatedArray
        });
    };

    // Styling configuration
    const paperStyle = {
        fontFamily: formatting.fontFamily || 'Arial',
        fontSize: formatting.fontSize || '11pt',
        lineHeight: formatting.lineSpacing || '1.15',
        padding: formatting.margins || '0.75in',
        color: formatting.textColor || '#1f2937'
    };

    const primaryColor = formatting.primaryColor || '#1e3a8a';

    const headingStyle = {
        color: primaryColor,
        borderBottom: currentTemplate === 'modern' 
            ? `2px solid ${primaryColor}` 
            : `1.5px solid ${primaryColor}`,
        paddingBottom: '3px',
        marginBottom: formatting.sectionSpacing || '12px',
        marginTop: formatting.sectionSpacing || '12px'
    };

    // Helper to render individual sections
    const renderSection = (sectionId, isSidebar = false) => {
        const isVisible = visibleSections[sectionId] !== false;
        if (!isVisible) return null;

        // Render Contact Info
        if (sectionId === 'personalInfo') {
            return (
                <header key={sectionId} className={`cv-header section-container template-${currentTemplate} ${isSidebar ? 'sidebar-header' : ''}`}>
                    <input 
                        className="input-name"
                        type="text" 
                        value={personalInfo.name || ''} 
                        onChange={(e) => handleFieldChange('personalInfo', 'name', e.target.value)}
                        placeholder="Your Full Name"
                        style={{ color: primaryColor }}
                    />
                    <input 
                        className="input-title"
                        type="text" 
                        value={personalInfo.jobTitle || ''} 
                        onChange={(e) => handleFieldChange('personalInfo', 'jobTitle', e.target.value)}
                        placeholder="Target Job Title"
                    />
                    <div className={`contact-row ${isSidebar ? 'contact-stack' : ''}`}>
                        <input 
                            type="email" 
                            value={personalInfo.email || ''} 
                            onChange={(e) => handleFieldChange('personalInfo', 'email', e.target.value)}
                            placeholder="email@example.com"
                        />
                        {!isSidebar && <span>•</span>}
                        <input 
                            type="text" 
                            value={personalInfo.phone || ''} 
                            onChange={(e) => handleFieldChange('personalInfo', 'phone', e.target.value)}
                            placeholder="Phone Number"
                        />
                        {!isSidebar && <span>•</span>}
                        <input 
                            type="text" 
                            value={personalInfo.location || ''} 
                            onChange={(e) => handleFieldChange('personalInfo', 'location', e.target.value)}
                            placeholder="City, State"
                        />
                    </div>
                    <div className={`contact-row secondary-contact ${isSidebar ? 'contact-stack' : ''}`}>
                        {personalInfo.linkedin !== undefined && (
                            <input 
                                type="text" 
                                value={personalInfo.linkedin || ''} 
                                onChange={(e) => handleFieldChange('personalInfo', 'linkedin', e.target.value)}
                                placeholder="linkedin.com/in/username"
                            />
                        )}
                        {personalInfo.github !== undefined && (
                            <input 
                                type="text" 
                                value={personalInfo.github || ''} 
                                onChange={(e) => handleFieldChange('personalInfo', 'github', e.target.value)}
                                placeholder="github.com/username"
                            />
                        )}
                        {personalInfo.website !== undefined && (
                            <input 
                                type="text" 
                                value={personalInfo.website || ''} 
                                onChange={(e) => handleFieldChange('personalInfo', 'website', e.target.value)}
                                placeholder="portfolio.com"
                            />
                        )}
                    </div>
                </header>
            );
        }

        // Render Summary
        if (sectionId === 'summary') {
            return (
                <section key={sectionId} className="section-container">
                    <h3 style={headingStyle}>Professional Summary</h3>
                    <div className="textarea-wrapper">
                        <textarea 
                            value={summary || ''}
                            onChange={(e) => handleSummaryChange(e.target.value)}
                            placeholder="Write a brief professional summary..."
                            rows={3}
                        />
                        <div className="sparkle-actions">
                            <button 
                                className="sparkle-btn star-btn" 
                                title="STAR Polish"
                                onClick={() => onTriggerAIRewrite(summary, 'Professional Summary', handleSummaryChange, 'star')}
                            >
                                ⭐ STAR
                            </button>
                            <button 
                                className="sparkle-btn" 
                                title="Quick AI Polish"
                                onClick={() => onTriggerAIRewrite(summary, 'Professional Summary', handleSummaryChange, 'general')}
                            >
                                ⚡
                            </button>
                        </div>
                    </div>
                </section>
            );
        }

        // Render Skills
        if (sectionId === 'skills') {
            return (
                <section key={sectionId} className="section-container">
                    <h3 style={headingStyle}>Core Skills</h3>
                    <div className={`skills-canvas-grid ${currentTemplate === 'modern' ? 'pill-style' : ''}`}>
                        {skills.map((skill, idx) => (
                            <div key={idx} className="skill-input-tag-wrapper">
                                <input 
                                    type="text"
                                    value={skill || ''}
                                    onChange={(e) => handleSkillChange(idx, e.target.value)}
                                    placeholder="Skill"
                                />
                                <button className="remove-skill-tag" onClick={() => handleRemoveSkill(idx)}>×</button>
                            </div>
                        ))}
                        <button className="add-skill-tag-btn" onClick={handleAddSkill}>+ Skill</button>
                    </div>
                </section>
            );
        }

        // Render Experience
        if (sectionId === 'experience') {
            return (
                <section key={sectionId} className="section-container">
                    <div className="section-title-flex">
                        <h3 style={{ ...headingStyle, flex: 1, margin: 0 }}>Work Experience</h3>
                        <button 
                            className="add-item-canvas-btn" 
                            onClick={() => handleAddArrayItem('experience', { company: '', position: '', startDate: '', endDate: '', description: '' })}
                        >
                            + Add Experience
                        </button>
                    </div>
                    <div className="items-list" style={{ marginTop: '10px' }}>
                        {experience.map((exp, idx) => (
                            <div key={exp.id || idx} className={`canvas-item-card template-${currentTemplate}`}>
                                <div className="canvas-item-actions">
                                    <button disabled={idx === 0} onClick={() => handleMoveArrayItem('experience', idx, -1)}>▲</button>
                                    <button disabled={idx === experience.length - 1} onClick={() => handleMoveArrayItem('experience', idx, 1)}>▼</button>
                                    <button className="delete" onClick={() => handleRemoveArrayItem('experience', idx)}>×</button>
                                </div>
                                <div className="item-row">
                                    <input 
                                        className="input-bold"
                                        type="text" 
                                        value={exp.company || ''} 
                                        onChange={(e) => handleArrayItemChange('experience', idx, 'company', e.target.value)}
                                        placeholder="Company Name"
                                    />
                                    <div className="dates-row">
                                        <input 
                                            type="text" 
                                            value={exp.startDate || ''} 
                                            onChange={(e) => handleArrayItemChange('experience', idx, 'startDate', e.target.value)}
                                            placeholder="Start Date"
                                        />
                                        <span>-</span>
                                        <input 
                                            type="text" 
                                            value={exp.endDate || ''} 
                                            onChange={(e) => handleArrayItemChange('experience', idx, 'endDate', e.target.value)}
                                            placeholder="End Date"
                                        />
                                    </div>
                                </div>
                                <div className="item-row">
                                    <input 
                                        className="input-italic"
                                        type="text" 
                                        value={exp.position || ''} 
                                        onChange={(e) => handleArrayItemChange('experience', idx, 'position', e.target.value)}
                                        placeholder="Job Title"
                                    />
                                </div>
                                <div className="textarea-wrapper" style={{ marginTop: '6px' }}>
                                    <textarea 
                                        value={exp.description || ''}
                                        onChange={(e) => handleArrayItemChange('experience', idx, 'description', e.target.value)}
                                        placeholder="Key achievements and impact (newline for bullet points)..."
                                        rows={4}
                                    />
                                    <div className="sparkle-actions">
                                        <button 
                                            className="sparkle-btn star-btn" 
                                            title="STAR Method Rewrite"
                                            onClick={() => onTriggerAIRewrite(
                                                exp.description, 
                                                `${exp.position || 'Role'} at ${exp.company || 'Company'}`, 
                                                (val) => handleArrayItemChange('experience', idx, 'description', val),
                                                'star'
                                            )}
                                        >
                                            ⭐ STAR
                                        </button>
                                        <button 
                                            className="sparkle-btn" 
                                            title="Quick AI Polish"
                                            onClick={() => onTriggerAIRewrite(
                                                exp.description, 
                                                `${exp.position || 'Role'} at ${exp.company || 'Company'}`, 
                                                (val) => handleArrayItemChange('experience', idx, 'description', val),
                                                'general'
                                            )}
                                        >
                                            ⚡
                                        </button>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                </section>
            );
        }

        // Render Projects
        if (sectionId === 'projects') {
            return (
                <section key={sectionId} className="section-container">
                    <div className="section-title-flex">
                        <h3 style={{ ...headingStyle, flex: 1, margin: 0 }}>Key Projects</h3>
                        <button 
                            className="add-item-canvas-btn" 
                            onClick={() => handleAddArrayItem('projects', { name: '', link: '', technologies: [], description: '' })}
                        >
                            + Add Project
                        </button>
                    </div>
                    <div className="items-list" style={{ marginTop: '10px' }}>
                        {projects.map((proj, idx) => (
                            <div key={proj.id || idx} className={`canvas-item-card template-${currentTemplate}`}>
                                <div className="canvas-item-actions">
                                    <button disabled={idx === 0} onClick={() => handleMoveArrayItem('projects', idx, -1)}>▲</button>
                                    <button disabled={idx === projects.length - 1} onClick={() => handleMoveArrayItem('projects', idx, 1)}>▼</button>
                                    <button className="delete" onClick={() => handleRemoveArrayItem('projects', idx)}>×</button>
                                </div>
                                <div className="item-row">
                                    <input 
                                        className="input-bold"
                                        type="text" 
                                        value={proj.name || ''} 
                                        onChange={(e) => handleArrayItemChange('projects', idx, 'name', e.target.value)}
                                        placeholder="Project Name"
                                    />
                                    <input 
                                        type="text" 
                                        value={proj.link || ''} 
                                        onChange={(e) => handleArrayItemChange('projects', idx, 'link', e.target.value)}
                                        placeholder="Project Link (e.g. github.com)"
                                        style={{ textAlign: 'right', fontSize: '0.85rem' }}
                                    />
                                </div>
                                <div className="item-row">
                                    <input 
                                        type="text" 
                                        value={Array.isArray(proj.technologies) ? proj.technologies.join(', ') : proj.technologies || ''} 
                                        onChange={(e) => handleArrayItemChange('projects', idx, 'technologies', e.target.value.split(',').map(t => t.trim()))}
                                        placeholder="Technologies (comma-separated, e.g. React, Node.js)"
                                        style={{ fontSize: '0.85rem', fontStyle: 'italic', color: primaryColor }}
                                    />
                                </div>
                                <div className="textarea-wrapper" style={{ marginTop: '6px' }}>
                                    <textarea 
                                        value={proj.description || ''}
                                        onChange={(e) => handleArrayItemChange('projects', idx, 'description', e.target.value)}
                                        placeholder="Project architecture and outcomes..."
                                        rows={3}
                                    />
                                    <div className="sparkle-actions">
                                        <button 
                                            className="sparkle-btn star-btn" 
                                            title="STAR Rewrite"
                                            onClick={() => onTriggerAIRewrite(
                                                proj.description, 
                                                `Project: ${proj.name || 'Project'}`, 
                                                (val) => handleArrayItemChange('projects', idx, 'description', val),
                                                'star'
                                            )}
                                        >
                                            ⭐ STAR
                                        </button>
                                        <button 
                                            className="sparkle-btn" 
                                            title="Quick Polish"
                                            onClick={() => onTriggerAIRewrite(
                                                proj.description, 
                                                `Project: ${proj.name || 'Project'}`, 
                                                (val) => handleArrayItemChange('projects', idx, 'description', val),
                                                'general'
                                            )}
                                        >
                                            ⚡
                                        </button>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                </section>
            );
        }

        // Render Education
        if (sectionId === 'education') {
            return (
                <section key={sectionId} className="section-container">
                    <div className="section-title-flex">
                        <h3 style={{ ...headingStyle, flex: 1, margin: 0 }}>Education</h3>
                        <button 
                            className="add-item-canvas-btn" 
                            onClick={() => handleAddArrayItem('education', { school: '', degree: '', fieldOfStudy: '', startDate: '', endDate: '', description: '' })}
                        >
                            + Add Education
                        </button>
                    </div>
                    <div className="items-list" style={{ marginTop: '10px' }}>
                        {education.map((edu, idx) => (
                            <div key={edu.id || idx} className={`canvas-item-card template-${currentTemplate}`}>
                                <div className="canvas-item-actions">
                                    <button disabled={idx === 0} onClick={() => handleMoveArrayItem('education', idx, -1)}>▲</button>
                                    <button disabled={idx === education.length - 1} onClick={() => handleMoveArrayItem('education', idx, 1)}>▼</button>
                                    <button className="delete" onClick={() => handleRemoveArrayItem('education', idx)}>×</button>
                                </div>
                                <div className="item-row">
                                    <input 
                                        className="input-bold"
                                        type="text" 
                                        value={edu.school || ''} 
                                        onChange={(e) => handleArrayItemChange('education', idx, 'school', e.target.value)}
                                        placeholder="University or School Name"
                                    />
                                    <div className="dates-row">
                                        <input 
                                            type="text" 
                                            value={edu.startDate || ''} 
                                            onChange={(e) => handleArrayItemChange('education', idx, 'startDate', e.target.value)}
                                            placeholder="Start"
                                        />
                                        <span>-</span>
                                        <input 
                                            type="text" 
                                            value={edu.endDate || ''} 
                                            onChange={(e) => handleArrayItemChange('education', idx, 'endDate', e.target.value)}
                                            placeholder="Graduation"
                                        />
                                    </div>
                                </div>
                                <div className="item-row">
                                    <input 
                                        className="input-italic"
                                        type="text" 
                                        value={`${edu.degree || ''}${edu.degree && edu.fieldOfStudy ? ', ' : ''}${edu.fieldOfStudy || ''}`}
                                        onChange={(e) => {
                                            const val = e.target.value;
                                            const parts = val.split(',');
                                            const deg = parts[0]?.trim() || '';
                                            const fos = parts[1]?.trim() || '';
                                            handleArrayItemChange('education', idx, 'degree', deg);
                                            handleArrayItemChange('education', idx, 'fieldOfStudy', fos);
                                        }}
                                        placeholder="Degree, Field of Study (e.g. B.S., Computer Science)"
                                    />
                                </div>
                                <input 
                                    type="text" 
                                    value={edu.description || ''} 
                                    onChange={(e) => handleArrayItemChange('education', idx, 'description', e.target.value)}
                                    placeholder="GPA, Honors, relevant courses..."
                                    style={{ fontSize: '0.85rem', marginTop: '4px' }}
                                />
                            </div>
                        ))}
                    </div>
                </section>
            );
        }

        // Render Certifications
        if (sectionId === 'certifications') {
            return (
                <section key={sectionId} className="section-container">
                    <div className="section-title-flex">
                        <h3 style={{ ...headingStyle, flex: 1, margin: 0 }}>Certifications</h3>
                        <button 
                            className="add-item-canvas-btn" 
                            onClick={() => handleAddArrayItem('certifications', { name: '', issuer: '', date: '' })}
                        >
                            + Add Cert
                        </button>
                    </div>
                    <div className="items-list" style={{ marginTop: '10px' }}>
                        {certifications.map((cert, idx) => (
                            <div key={cert.id || idx} className={`canvas-item-card template-${currentTemplate}`}>
                                <div className="canvas-item-actions">
                                    <button disabled={idx === 0} onClick={() => handleMoveArrayItem('certifications', idx, -1)}>▲</button>
                                    <button disabled={idx === certifications.length - 1} onClick={() => handleMoveArrayItem('certifications', idx, 1)}>▼</button>
                                    <button className="delete" onClick={() => handleRemoveArrayItem('certifications', idx)}>×</button>
                                </div>
                                <div className="item-row">
                                    <input 
                                        className="input-bold"
                                        type="text" 
                                        value={cert.name || ''} 
                                        onChange={(e) => handleArrayItemChange('certifications', idx, 'name', e.target.value)}
                                        placeholder="Certification Name"
                                    />
                                    <input 
                                        type="text" 
                                        value={cert.date || ''} 
                                        onChange={(e) => handleArrayItemChange('certifications', idx, 'date', e.target.value)}
                                        placeholder="Date"
                                        style={{ textAlign: 'right', fontSize: '0.85rem' }}
                                    />
                                </div>
                                <input 
                                    type="text" 
                                    value={cert.issuer || ''} 
                                    onChange={(e) => handleArrayItemChange('certifications', idx, 'issuer', e.target.value)}
                                    placeholder="Issuing Organization"
                                    style={{ fontSize: '0.85rem', marginTop: '2px' }}
                                />
                            </div>
                        ))}
                    </div>
                </section>
            );
        }

        // Render Achievements
        if (sectionId === 'achievements') {
            return (
                <section key={sectionId} className="section-container">
                    <div className="section-title-flex">
                        <h3 style={{ ...headingStyle, flex: 1, margin: 0 }}>Achievements</h3>
                        <button 
                            className="add-item-canvas-btn" 
                            onClick={() => handleAddArrayItem('achievements', { title: '', date: '' })}
                        >
                            + Add Achievement
                        </button>
                    </div>
                    <div className="items-list" style={{ marginTop: '10px' }}>
                        {achievements.map((ach, idx) => (
                            <div key={ach.id || idx} className={`canvas-item-card template-${currentTemplate}`}>
                                <div className="canvas-item-actions">
                                    <button disabled={idx === 0} onClick={() => handleMoveArrayItem('achievements', idx, -1)}>▲</button>
                                    <button disabled={idx === achievements.length - 1} onClick={() => handleMoveArrayItem('achievements', idx, 1)}>▼</button>
                                    <button className="delete" onClick={() => handleRemoveArrayItem('achievements', idx)}>×</button>
                                </div>
                                <div className="item-row">
                                    <input 
                                        type="text" 
                                        value={ach.title || ''} 
                                        onChange={(e) => handleArrayItemChange('achievements', idx, 'title', e.target.value)}
                                        placeholder="Achievement details..."
                                    />
                                    <input 
                                        type="text" 
                                        value={ach.date || ''} 
                                        onChange={(e) => handleArrayItemChange('achievements', idx, 'date', e.target.value)}
                                        placeholder="Date"
                                        style={{ textAlign: 'right', fontSize: '0.85rem' }}
                                    />
                                </div>
                            </div>
                        ))}
                    </div>
                </section>
            );
        }

        // Render Custom Section
        if (sectionId.startsWith('custom_')) {
            const customContent = resumeData[sectionId] || '';
            const handleCustomChange = (val) => {
                onChangeData({
                    ...resumeData,
                    [sectionId]: val
                });
            };
            const customName = sectionId.replace('custom_', '').toUpperCase();

            return (
                <section key={sectionId} className="section-container">
                    <h3 style={headingStyle}>{customName}</h3>
                    <div className="textarea-wrapper">
                        <textarea 
                            value={customContent}
                            onChange={(e) => handleCustomChange(e.target.value)}
                            placeholder="Add custom details or bullet points..."
                            rows={4}
                        />
                        <div className="sparkle-actions">
                            <button 
                                className="sparkle-btn star-btn" 
                                title="STAR Polish"
                                onClick={() => onTriggerAIRewrite(customContent, customName, handleCustomChange, 'star')}
                            >
                                ⭐ STAR
                            </button>
                            <button 
                                className="sparkle-btn" 
                                title="Quick Polish"
                                onClick={() => onTriggerAIRewrite(customContent, customName, handleCustomChange, 'general')}
                            >
                                ⚡
                            </button>
                        </div>
                    </div>
                </section>
            );
        }

        return null;
    };

    // Two-Column Split Layout separation
    const sidebarSectionsList = ['personalInfo', 'skills', 'education', 'certifications'];

    return (
        <div className="resume-paper-container">
            <div className={`resume-paper template-${currentTemplate}`} style={paperStyle}>
                
                {currentTemplate === 'two-column' ? (
                    <div className="two-column-layout">
                        <div className="two-column-sidebar">
                            {sectionsOrder
                                .filter(s => sidebarSectionsList.includes(s))
                                .map(sectionId => renderSection(sectionId, true))}
                        </div>
                        <div className="two-column-main">
                            {sectionsOrder
                                .filter(s => !sidebarSectionsList.includes(s))
                                .map(sectionId => renderSection(sectionId, false))}
                        </div>
                    </div>
                ) : (
                    sectionsOrder.map(sectionId => renderSection(sectionId, false))
                )}

            </div>

            <style dangerouslySetInnerHTML={{
                __html: `
                .resume-paper-container {
                    display: flex;
                    justify-content: center;
                    width: 100%;
                    background: transparent;
                }
                .resume-paper {
                    background: white !important;
                    box-shadow: 0 10px 40px rgba(0, 0, 0, 0.4);
                    border-radius: 6px;
                    width: 100%;
                    max-width: 800px;
                    min-height: 297mm;
                    box-sizing: border-box;
                    text-align: left;
                    transition: all 0.3s ease;
                }

                /* Modern Tech Template Styles */
                .resume-paper.template-modern {
                    border-top: 5px solid ${primaryColor};
                }
                .resume-paper.template-modern .cv-header {
                    text-align: left;
                    border-bottom: 1px solid #e5e7eb;
                    padding-bottom: 12px;
                }
                .resume-paper.template-modern .input-name {
                    text-align: left;
                }
                .resume-paper.template-modern .input-title {
                    text-align: left;
                }
                .resume-paper.template-modern .contact-row {
                    justify-content: flex-start;
                }
                .resume-paper.template-modern .skills-canvas-grid.pill-style .skill-input-tag-wrapper {
                    border-radius: 20px;
                    background: #f0fdf4;
                    border-color: #bbf7d0;
                    color: #166534;
                    padding: 3px 10px;
                }
                .resume-paper.template-modern .skills-canvas-grid.pill-style .add-skill-tag-btn {
                    border-radius: 20px;
                }

                /* Harvard Classic Template Styles */
                .resume-paper.template-classic .cv-header {
                    text-align: center;
                    border-bottom: 2px solid #111827;
                    padding-bottom: 10px;
                }
                .resume-paper.template-classic .input-name {
                    text-align: center;
                    font-family: Georgia, 'Times New Roman', serif;
                    letter-spacing: 0.02em;
                }
                .resume-paper.template-classic .input-title {
                    text-align: center;
                    font-family: Georgia, 'Times New Roman', serif;
                }
                .resume-paper.template-classic .contact-row {
                    justify-content: center;
                }

                /* Two Column Layout Styles */
                .two-column-layout {
                    display: grid;
                    grid-template-columns: 32% 65%;
                    gap: 3%;
                }
                .two-column-sidebar {
                    border-right: 1.5px solid #e5e7eb;
                    padding-right: 15px;
                }
                .two-column-sidebar .sidebar-header {
                    text-align: left;
                }
                .two-column-sidebar .input-name {
                    font-size: 1.6rem;
                    text-align: left;
                }
                .two-column-sidebar .input-title {
                    font-size: 0.95rem;
                    text-align: left;
                }
                .contact-stack {
                    display: flex;
                    flex-direction: column;
                    align-items: flex-start !important;
                    gap: 3px;
                }
                .contact-stack input {
                    text-align: left !important;
                    width: 100% !important;
                }

                .section-container {
                    margin-bottom: 12px;
                    position: relative;
                }
                .cv-header {
                    margin-bottom: 20px;
                }
                .input-name {
                    font-size: 2.2rem;
                    font-weight: 800;
                    letter-spacing: -0.02em;
                    display: block;
                    width: 100%;
                }
                .input-title {
                    font-size: 1.15rem;
                    font-weight: 600;
                    color: #4b5563;
                    letter-spacing: 0.05em;
                    text-transform: uppercase;
                    margin-bottom: 10px;
                    display: block;
                    width: 100%;
                }
                .contact-row {
                    display: flex;
                    align-items: center;
                    flex-wrap: wrap;
                    gap: 6px;
                    font-size: 0.85rem;
                    color: #4b5563;
                }
                .contact-row input {
                    width: auto;
                    min-width: 80px;
                    color: #4b5563;
                    font-size: 0.85rem;
                }
                .secondary-contact {
                    margin-top: 4px;
                }
                .secondary-contact input {
                    color: #6b7280;
                    font-size: 0.8rem;
                }
                .resume-paper input, .resume-paper textarea {
                    border: none;
                    background: transparent;
                    font-family: inherit;
                    font-size: inherit;
                    line-height: inherit;
                    color: inherit;
                    font-weight: inherit;
                    width: 100%;
                    padding: 3px 6px;
                    margin: -3px -6px;
                    border-radius: 4px;
                    outline: none;
                    transition: background-color 0.15s, box-shadow 0.15s;
                }
                .resume-paper input:hover, .resume-paper textarea:hover {
                    background: rgba(99, 102, 241, 0.03);
                }
                .resume-paper input:focus, .resume-paper textarea:focus {
                    background: rgba(99, 102, 241, 0.05);
                    box-shadow: 0 0 0 1px rgba(99, 102, 241, 0.2);
                }
                .input-bold {
                    font-weight: 700;
                }
                .input-italic {
                    font-style: italic;
                    color: #4b5563;
                }
                .textarea-wrapper {
                    position: relative;
                }
                .resume-paper textarea {
                    resize: none;
                    overflow: hidden;
                    width: 100%;
                    display: block;
                    white-space: pre-wrap;
                }

                .sparkle-actions {
                    position: absolute;
                    right: 8px;
                    top: 8px;
                    display: flex;
                    gap: 5px;
                    opacity: 0;
                    transition: opacity 0.2s;
                }
                .textarea-wrapper:hover .sparkle-actions {
                    opacity: 1;
                }
                .sparkle-btn {
                    background: rgba(99, 102, 241, 0.1);
                    border: 1px solid rgba(99, 102, 241, 0.2);
                    color: #4f46e5;
                    border-radius: 6px;
                    padding: 2px 8px;
                    cursor: pointer;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    font-size: 0.72rem;
                    font-weight: 600;
                    transition: all 0.2s;
                }
                .sparkle-btn.star-btn {
                    background: rgba(245, 158, 11, 0.1);
                    border-color: rgba(245, 158, 11, 0.3);
                    color: #d97706;
                }
                .sparkle-btn:hover {
                    background: #4f46e5;
                    color: white;
                }
                .sparkle-btn.star-btn:hover {
                    background: #d97706;
                    color: white;
                }
                
                /* Skills layout */
                .skills-canvas-grid {
                    display: flex;
                    flex-wrap: wrap;
                    gap: 8px;
                }
                .skill-input-tag-wrapper {
                    display: flex;
                    align-items: center;
                    background: #f3f4f6;
                    border: 1px solid #e5e7eb;
                    border-radius: 6px;
                    padding: 2px 6px;
                    font-size: 0.85rem;
                    position: relative;
                }
                .skill-input-tag-wrapper input {
                    width: 80px;
                    padding: 0;
                    margin: 0;
                    font-size: 0.85rem;
                    text-align: center;
                }
                .remove-skill-tag {
                    background: none;
                    border: none;
                    color: #9ca3af;
                    cursor: pointer;
                    margin-left: 4px;
                    font-size: 0.9rem;
                    line-height: 1;
                    padding: 0;
                }
                .remove-skill-tag:hover {
                    color: #ef4444;
                }
                .add-skill-tag-btn {
                    background: transparent;
                    border: 1px dashed #9ca3af;
                    color: #4b5563;
                    border-radius: 6px;
                    padding: 3px 10px;
                    font-size: 0.8rem;
                    cursor: pointer;
                    font-weight: 500;
                    transition: all 0.15s;
                }
                .add-skill-tag-btn:hover {
                    border-color: #4f46e5;
                    color: #4f46e5;
                    background: rgba(99, 102, 241, 0.02);
                }

                /* Section header flex */
                .section-title-flex {
                    display: flex;
                    justify-content: space-between;
                    align-items: flex-end;
                    border-bottom: 2px solid;
                    margin-bottom: 8px;
                }
                .section-title-flex h3 {
                    border-bottom: none !important;
                    padding-bottom: 0 !important;
                    margin: 0 !important;
                }
                .add-item-canvas-btn {
                    background: none;
                    border: none;
                    color: #4f46e5;
                    font-size: 0.85rem;
                    font-weight: 600;
                    cursor: pointer;
                    padding-bottom: 2px;
                }
                .add-item-canvas-btn:hover {
                    text-decoration: underline;
                }

                /* Cards inside lists */
                .canvas-item-card {
                    position: relative;
                    margin-bottom: 12px;
                    padding-bottom: 8px;
                    border-bottom: 1px dashed #e5e7eb;
                }
                .canvas-item-card:last-child {
                    border-bottom: none;
                    margin-bottom: 0;
                }
                .canvas-item-actions {
                    position: absolute;
                    left: -40px;
                    top: 0;
                    display: flex;
                    flex-direction: column;
                    gap: 2px;
                    opacity: 0;
                    transition: opacity 0.2s;
                }
                .canvas-item-card:hover .canvas-item-actions {
                    opacity: 1;
                }
                .canvas-item-actions button {
                    background: white;
                    border: 1px solid #d1d5db;
                    color: #4b5563;
                    border-radius: 4px;
                    cursor: pointer;
                    width: 22px;
                    height: 22px;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    font-size: 0.65rem;
                }
                .canvas-item-actions button:hover {
                    background: #f3f4f6;
                }
                .canvas-item-actions button.delete {
                    color: #ef4444;
                }
                .canvas-item-actions button.delete:hover {
                    background: #fee2e2;
                }
                .item-row {
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                }
                .dates-row {
                    display: flex;
                    align-items: center;
                    gap: 4px;
                    font-size: 0.85rem;
                    color: #4b5563;
                }
                .dates-row input {
                    width: 70px;
                    text-align: right;
                }

                /* Print Styles */
                @media print {
                    .resume-paper-container {
                        padding: 0 !important;
                    }
                    .resume-paper {
                        box-shadow: none !important;
                        padding: 0 !important;
                        margin: 0 !important;
                        width: 100% !important;
                        max-width: 100% !important;
                    }
                    .canvas-item-actions, .add-item-canvas-btn, .add-skill-tag-btn, .remove-skill-tag, .sparkle-actions {
                        display: none !important;
                    }
                    .resume-paper input, .resume-paper textarea {
                        padding: 0 !important;
                        margin: 0 !important;
                        box-shadow: none !important;
                        background: transparent !important;
                    }
                    .skill-input-tag-wrapper {
                        padding: 1px 4px !important;
                        border-color: #d1d5db !important;
                    }
                }
            `}} />
        </div>
    );
};

export default ResumeCanvas;
