import React from 'react';
import DropZone from './DropZone';
import './StageOne.css';

export default function StageOne({ onFileSelect, onNext, hasFile, loading, loadingMessage }) {
  return (
    <div className="stage-container fade-in">
      <div className="stage-content">
        <div className="stage-header">
          <h1 className="stage-title">Upload a Room</h1>
          <p className="stage-description">
            We'll rebuild it in 3D to see how your piece fits.
          </p>
        </div>

        <DropZone
          onFileSelect={onFileSelect}
          label="Drop room photo"
          subtitle="A clear, well-lit photo of the space"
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
              Scan Room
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
