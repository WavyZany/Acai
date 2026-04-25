import React from 'react';
import './StageThree.css';

export default function StageThree({ furnitureAnalysis, placement, onReset }) {
  return (
    <div className="stage-container fade-in">
      <div className="stage-content-wide">
        <div className="stage-header">
          <h1 className="stage-title">Your 3D Studio</h1>
          <p className="stage-description">
            Explore your furniture in the room and adjust placement as needed.
          </p>
        </div>

        <div className="studio-layout">
          {/* Left Panel - Analysis Info */}
          <div className="info-panel slide-in">
            {furnitureAnalysis && (
              <div className="info-card">
                <div className="card-header">
                  <div className="success-badge">
                    <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
                      <path d="M16.667 5L7.5 14.167L3.333 10" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                    Furniture Analyzed
                  </div>
                </div>
                
                <div className="info-section">
                  <h3 className="section-title">Details</h3>
                  <div className="info-grid">
                    <div className="info-item">
                      <span className="info-label">Model</span>
                      <span className="info-value">{furnitureAnalysis.selectedModel}</span>
                    </div>
                    <div className="info-item">
                      <span className="info-label">Style</span>
                      <span className="info-value">{furnitureAnalysis.style}</span>
                    </div>
                    <div className="info-item">
                      <span className="info-label">Material</span>
                      <span className="info-value">{furnitureAnalysis.material}</span>
                    </div>
                  </div>
                </div>

                <div className="info-section">
                  <h3 className="section-title">Dimensions</h3>
                  <div className="dimensions-grid">
                    <div className="dimension-item">
                      <span className="dimension-label">Width</span>
                      <span className="dimension-value">{furnitureAnalysis.width}m</span>
                    </div>
                    <div className="dimension-item">
                      <span className="dimension-label">Height</span>
                      <span className="dimension-value">{furnitureAnalysis.height}m</span>
                    </div>
                    <div className="dimension-item">
                      <span className="dimension-label">Depth</span>
                      <span className="dimension-value">{furnitureAnalysis.depth}m</span>
                    </div>
                  </div>
                </div>

                <div className="info-section">
                  <h3 className="section-title">Colors</h3>
                  <div className="color-display">
                    <div className="color-item">
                      <div className="color-box" style={{ background: furnitureAnalysis.primaryColor }}></div>
                      <span className="color-label">Primary</span>
                    </div>
                    <div className="color-item">
                      <div className="color-box" style={{ background: furnitureAnalysis.secondaryColor }}></div>
                      <span className="color-label">Secondary</span>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {placement && (
              <div className="info-card">
                <div className="card-header">
                  <div className="harmony-badge">
                    <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
                      <path d="M10 2L12.5 7.5L18 8.5L14 13L15 18.5L10 15.5L5 18.5L6 13L2 8.5L7.5 7.5L10 2Z" fill="currentColor"/>
                    </svg>
                    Harmony Score: {placement.harmony}/100
                  </div>
                </div>
                
                <div className="info-section">
                  <h3 className="section-title">Placement</h3>
                  <div className="placement-info">
                    <p className="placement-narrative">{placement.narrative}</p>
                    <div className="placement-coords">
                      <span>Position: x={placement.x?.toFixed(2)}, z={placement.z?.toFixed(2)}</span>
                      <span>Rotation: {(placement.rotationY * 180 / Math.PI)?.toFixed(0)}°</span>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Center - 3D Viewer Placeholder */}
          <div className="viewer-container scale-in">
            <div className="viewer-placeholder">
              <div className="viewer-icon">
                <svg width="80" height="80" viewBox="0 0 80 80" fill="none">
                  <rect x="10" y="20" width="60" height="40" rx="4" stroke="var(--primary)" strokeWidth="2" fill="var(--secondary)"/>
                  <path d="M20 30L40 45L60 30" stroke="var(--primary)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                  <path d="M40 45V55" stroke="var(--primary)" strokeWidth="2" strokeLinecap="round"/>
                  <circle cx="40" cy="40" r="8" fill="var(--accent)" opacity="0.5"/>
                </svg>
              </div>
              <h3>3D Viewer</h3>
              <p>Interactive 3D room visualization will appear here</p>
            </div>
          </div>
        </div>

        <div className="action-bar">
          <button className="secondary-button" onClick={onReset}>
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
              <path d="M7 4L3 8L7 12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              <path d="M3 8H13C15.2091 8 17 9.79086 17 12C17 14.2091 15.2091 16 13 16H11" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
            </svg>
            Start Over
          </button>
          
          <button className="primary-button">
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
              <path d="M10 4V16M4 10H16" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
            </svg>
            Export Scene
          </button>
        </div>
      </div>
    </div>
  );
}

// Made with Bob
