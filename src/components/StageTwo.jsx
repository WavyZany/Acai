import React from 'react';
import DropZone from './DropZone';
import './StageTwo.css';

export default function StageTwo({ onFileSelect, onNext, hasFile, loading, loadingMessage, roomAnalysis, visionDetection }) {
  return (
    <div className="stage-container fade-in">
      <div className="stage-content">
        <div className="stage-header">
          <h1 className="stage-title">Upload Furniture</h1>
          <p className="stage-description">
            Show us the piece you'd like to place in your room.
          </p>
        </div>

        {visionDetection && visionDetection.detected && (
          <div className="vision-detection-card slide-in">
            <div className="card-header">
              <div className="vision-badge">
                <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
                  <path d="M10 3C5 3 1.73 7.11 1 10c.73 2.89 4 7 9 7s8.27-4.11 9-7c-.73-2.89-4-7-9-7z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                  <circle cx="10" cy="10" r="3" stroke="currentColor" strokeWidth="2"/>
                </svg>
                Cloud Vision Detected
              </div>
            </div>
            <div className="vision-content">
              <div className="vision-main">
                <span className="vision-type">{visionDetection.furnitureType}</span>
                <span className="vision-confidence">{(visionDetection.confidence * 100).toFixed(0)}% confident</span>
              </div>
              {visionDetection.labels && visionDetection.labels.length > 0 && (
                <div className="vision-labels">
                  {visionDetection.labels.slice(0, 3).map((label, i) => (
                    <span key={i} className="vision-label">{label}</span>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {roomAnalysis && (
          <div className="analysis-card slide-in">
            <div className="card-header">
              <div className="success-badge">
                <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
                  <path d="M16.667 5L7.5 14.167L3.333 10" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
                Room Scanned
              </div>
            </div>
            <div className="analysis-grid">
              <div className="analysis-item">
                <span className="analysis-label">Style</span>
                <span className="analysis-value">{roomAnalysis.style}</span>
              </div>
              <div className="analysis-item">
                <span className="analysis-label">Lighting</span>
                <span className="analysis-value">{roomAnalysis.lighting}</span>
              </div>
              <div className="analysis-item">
                <span className="analysis-label">Floor</span>
                <span className="analysis-value">{roomAnalysis.floorType}</span>
              </div>
              <div className="analysis-item">
                <span className="analysis-label">Mood</span>
                <span className="analysis-value">{roomAnalysis.mood}</span>
              </div>
            </div>
            {roomAnalysis.palette && roomAnalysis.palette.length > 0 && (
              <div className="color-palette">
                <span className="palette-label">Color Palette</span>
                <div className="palette-colors">
                  {roomAnalysis.palette.map((color, i) => (
                    <div
                      key={i}
                      className="color-swatch"
                      style={{ background: color }}
                      title={color}
                    />
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        <DropZone
          onFileSelect={onFileSelect}
          label="Drop furniture photo"
          subtitle="A clear photo showing the piece from the front"
        />

        <button
          className="primary-button"
          onClick={onNext}
          disabled={!hasFile || loading}
        >
          {loading ? (
            <>
              <span className="button-spinner"></span>
              {loadingMessage}
            </>
          ) : (
            <>
              Place in Room
              <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
                <path d="M7 4L13 10L7 16" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </>
          )}
        </button>
      </div>
    </div>
  );
}

// Made with Bob
