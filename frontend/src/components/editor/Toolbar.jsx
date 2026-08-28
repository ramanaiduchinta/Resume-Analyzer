import React from 'react';

const Toolbar = ({ formatting, onChangeFormatting }) => {
    const templates = [
        { id: 'classic', label: '🏛️ Harvard Classic' },
        { id: 'modern', label: '✨ Modern Tech' },
        { id: 'two-column', label: '📑 Two-Column Split' }
    ];
    const fonts = ['Arial', 'Georgia', 'Times New Roman', 'Courier New', 'Verdana', 'Trebuchet MS'];
    const fontSizes = ['9pt', '10pt', '11pt', '12pt', '14pt'];
    const lineSpacings = ['1.0', '1.15', '1.3', '1.5'];
    const margins = ['0.5in', '0.75in', '1.0in', '1.25in'];
    const sectionSpacings = ['8px', '12px', '16px', '20px', '24px'];

    const handleSelectChange = (key, value) => {
        onChangeFormatting({
            ...formatting,
            [key]: value
        });
    };

    return (
        <div className="editor-toolbar glass-card">
            <div className="toolbar-group template-picker-group">
                <label>Template</label>
                <select 
                    value={formatting.template || 'classic'} 
                    onChange={(e) => handleSelectChange('template', e.target.value)}
                    style={{ borderColor: 'var(--accent)', fontWeight: 600 }}
                >
                    {templates.map(t => <option key={t.id} value={t.id}>{t.label}</option>)}
                </select>
            </div>

            <div className="toolbar-group">
                <label>Font</label>
                <select 
                    value={formatting.fontFamily || 'Arial'} 
                    onChange={(e) => handleSelectChange('fontFamily', e.target.value)}
                >
                    {fonts.map(f => <option key={f} value={f}>{f}</option>)}
                </select>
            </div>

            <div className="toolbar-group">
                <label>Size</label>
                <select 
                    value={formatting.fontSize || '11pt'} 
                    onChange={(e) => handleSelectChange('fontSize', e.target.value)}
                >
                    {fontSizes.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
            </div>

            <div className="toolbar-group">
                <label>Spacing</label>
                <select 
                    value={formatting.lineSpacing || '1.15'} 
                    onChange={(e) => handleSelectChange('lineSpacing', e.target.value)}
                >
                    {lineSpacings.map(sp => <option key={sp} value={sp}>{sp}x</option>)}
                </select>
            </div>

            <div className="toolbar-group">
                <label>Margins</label>
                <select 
                    value={formatting.margins || '0.75in'} 
                    onChange={(e) => handleSelectChange('margins', e.target.value)}
                >
                    {margins.map(m => <option key={m} value={m}>{m}</option>)}
                </select>
            </div>

            <div className="toolbar-group">
                <label>Section Space</label>
                <select 
                    value={formatting.sectionSpacing || '12px'} 
                    onChange={(e) => handleSelectChange('sectionSpacing', e.target.value)}
                >
                    {sectionSpacings.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
            </div>

            <div className="toolbar-group color-picker-group">
                <label>Accent</label>
                <input 
                    type="color" 
                    value={formatting.primaryColor || '#1e3a8a'} 
                    onChange={(e) => handleSelectChange('primaryColor', e.target.value)} 
                />
            </div>

            <style dangerouslySetInnerHTML={{
                __html: `
                .editor-toolbar {
                    display: flex;
                    flex-wrap: wrap;
                    gap: 15px;
                    padding: 10px 20px !important;
                    align-items: center;
                    background: rgba(25, 25, 25, 0.9) !important;
                    border-radius: 8px !important;
                    margin-bottom: 20px;
                    border: 1px solid var(--border-subtle);
                }
                .toolbar-group {
                    display: flex;
                    align-items: center;
                    gap: 8px;
                }
                .toolbar-group label {
                    margin: 0;
                    font-size: 0.75rem;
                    color: var(--text-secondary);
                    text-transform: uppercase;
                    letter-spacing: 0.05em;
                }
                .toolbar-group select {
                    background: #222;
                    border: 1px solid rgba(255, 255, 255, 0.1);
                    color: white;
                    padding: 6px 12px;
                    border-radius: 6px;
                    font-size: 0.85rem;
                    outline: none;
                    cursor: pointer;
                    transition: border-color 0.2s;
                }
                .toolbar-group select:focus {
                    border-color: var(--accent);
                }
                .color-picker-group input[type="color"] {
                    border: none;
                    width: 30px;
                    height: 30px;
                    border-radius: 50%;
                    cursor: pointer;
                    background: none;
                    padding: 0;
                }
                .color-picker-group input[type="color"]::-webkit-color-swatch-wrapper {
                    padding: 0;
                }
                .color-picker-group input[type="color"]::-webkit-color-swatch {
                    border: 1px solid rgba(255, 255, 255, 0.2);
                    border-radius: 50%;
                }
                @media print {
                    .editor-toolbar {
                        display: none !important;
                    }
                }
            `}} />
        </div>
    );
};

export default Toolbar;
