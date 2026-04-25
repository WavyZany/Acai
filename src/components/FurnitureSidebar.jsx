import React, { useState } from 'react';
import './FurnitureSidebar.css';

export default function FurnitureSidebar({ onAddFurniture, onUndo, onRedo, canUndo, canRedo }) {
  const [isExpanded, setIsExpanded] = useState(false);
  const [uploadedImage, setUploadedImage] = useState(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  const handleFileSelect = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onloadend = () => {
      setUploadedImage(reader.result);
    };
    reader.readAsDataURL(file);

    // Trigger furniture analysis
    setIsAnalyzing(true);
    await onAddFurniture(file);
    setIsAnalyzing(false);
    setUploadedImage(null);
  };

  return (
    <>
      <div className={`furniture-sidebar ${isExpanded ? 'expanded' : ''}`}>
        <button 
          className="sidebar-toggle"
          onClick={() => setIsExpanded(!isExpanded)}
          title={isExpanded ? "Collapse" : "Expand"}
        >
          <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
            {isExpanded ? (
              <path d="M15 5L5 15M5 5L15 15" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
            ) : (
              <path d="M4 6H16M4 10H16M4 14H16" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
            )}
          </svg>
        </button>

        {isExpanded && (
          <div className="sidebar-content">
            <h3 className="sidebar-title">Studio Tools</h3>

            {/* Undo/Redo Section */}
            <div className="sidebar-section">
              <label className="section-label">History</label>
              <div className="history-controls">
                <button 
                  className="history-btn"
                  onClick={onUndo}
                  disabled={!canUndo}
                  title="Undo (Ctrl+Z)"
                >
                  <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
                    <path d="M4 8H14C15.1046 8 16 8.89543 16 10C16 11.1046 15.1046 12 14 12H10" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
                    <path d="M7 5L4 8L7 11" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                  Undo
                </button>
                <button 
                  className="history-btn"
                  onClick={onRedo}
                  disabled={!canRedo}
                  title="Redo (Ctrl+Y)"
                >
                  <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
                    <path d="M14 8H4C2.89543 8 2 8.89543 2 10C2 11.1046 2.89543 12 4 12H8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
                    <path d="M11 5L14 8L11 11" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                  Redo
                </button>
              </div>
            </div>

            {/* Add Furniture Section */}
            <div className="sidebar-section">
              <label className="section-label">Add Furniture</label>
              <div className="add-furniture-area">
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleFileSelect}
                  id="furniture-upload"
                  style={{ display: 'none' }}
                />
                <label htmlFor="furniture-upload" className="upload-label">
                  {isAnalyzing ? (
                    <>
                      <div className="analyzing-spinner"></div>
                      <span>Analyzing...</span>
                    </>
                  ) : uploadedImage ? (
                    <>
                      <img src={uploadedImage} alt="Preview" className="upload-preview" />
                      <span>Processing...</span>
                    </>
                  ) : (
                    <>
                      <svg width="32" height="32" viewBox="0 0 32 32" fill="none">
                        <rect x="6" y="6" width="20" height="20" rx="2" stroke="currentColor" strokeWidth="2" fill="none"/>
                        <path d="M16 12V20M12 16H20" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
                      </svg>
                      <span>Upload Furniture Photo</span>
                      <small>AI will analyze and place it</small>
                    </>
                  )}
                </label>
              </div>
            </div>

            {/* Quick Add Presets */}
            <div className="sidebar-section">
              <label className="section-label">Quick Add</label>
              <div className="preset-grid">
                <button className="preset-btn" onClick={() => onAddFurniture('chair')}>
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                    <rect x="6" y="10" width="12" height="8" rx="1" stroke="currentColor" strokeWidth="1.5"/>
                    <path d="M6 10V6C6 5.44772 6.44772 5 7 5H17C17.5523 5 18 5.44772 18 6V10" stroke="currentColor" strokeWidth="1.5"/>
                    <path d="M8 18V21M16 18V21" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
                  </svg>
                  Chair
                </button>
                <button className="preset-btn" onClick={() => onAddFurniture('table')}>
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                    <rect x="4" y="10" width="16" height="2" rx="1" stroke="currentColor" strokeWidth="1.5"/>
                    <path d="M6 12V20M18 12V20M10 12V20M14 12V20" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
                  </svg>
                  Table
                </button>
              </div>
            </div>

            {/* Info Section */}
            <div className="sidebar-section sidebar-info">
              <div className="info-item">
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                  <circle cx="8" cy="8" r="6" stroke="currentColor" strokeWidth="1.5"/>
                  <path d="M8 8V11M8 5V6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
                </svg>
                <span>Click furniture to select and transform</span>
              </div>
              <div className="info-item">
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                  <path d="M8 2L2 8L8 14L14 8L8 2Z" stroke="currentColor" strokeWidth="1.5" fill="none"/>
                </svg>
                <span>Drag to move furniture around</span>
              </div>
            </div>
          </div>
        )}
      </div>
    </>
  );
}

// Made with Bob
