import React from 'react';
import './TransformControls.css';

export default function TransformControls({
  selectedFurniture,
  onRotate,
  onScale,
  onPositionY,
  onDelete,
  onDeselect
}) {
  if (!selectedFurniture) return null;

  const handleRotationChange = (e) => {
    const degrees = parseFloat(e.target.value);
    const radians = (degrees * Math.PI) / 180;
    onRotate(radians);
  };

  const handleScaleChange = (axis, value) => {
    onScale(axis, parseFloat(value));
  };

  const handlePositionYChange = (e) => {
    const value = parseFloat(e.target.value);
    onPositionY(value);
  };

  const currentRotationDegrees = Math.round((selectedFurniture.rotation * 180) / Math.PI);
  const currentY = selectedFurniture.position.y || 0;

  return (
    <div className="transform-controls fade-in">
      <div className="controls-header">
        <h3>Transform Controls</h3>
        <button className="close-btn" onClick={onDeselect} title="Deselect">
          <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
            <path d="M15 5L5 15M5 5L15 15" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
          </svg>
        </button>
      </div>

      <div className="control-section">
        <label className="control-label">
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
            <circle cx="8" cy="8" r="6" stroke="currentColor" strokeWidth="1.5" fill="none"/>
            <path d="M8 2V8L11 11" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
          </svg>
          Rotation
        </label>
        <div className="rotation-control">
          <input
            type="range"
            min="0"
            max="360"
            value={currentRotationDegrees}
            onChange={handleRotationChange}
            className="rotation-slider"
          />
          <div className="rotation-display">
            <input
              type="number"
              min="0"
              max="360"
              value={currentRotationDegrees}
              onChange={handleRotationChange}
              className="rotation-input"
            />
            <span>°</span>
          </div>
        </div>
        <div className="rotation-presets">
          <button onClick={() => onRotate(0)}>0°</button>
          <button onClick={() => onRotate(Math.PI / 2)}>90°</button>
          <button onClick={() => onRotate(Math.PI)}>180°</button>
          <button onClick={() => onRotate((3 * Math.PI) / 2)}>270°</button>
        </div>
      </div>

      <div className="control-section">
        <label className="control-label">
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
            <rect x="3" y="3" width="10" height="10" stroke="currentColor" strokeWidth="1.5" fill="none"/>
            <path d="M3 3L13 13M13 3L3 13" stroke="currentColor" strokeWidth="1.5"/>
          </svg>
          Scale
        </label>
        <div className="scale-controls">
          <div className="scale-item">
            <span className="scale-label">Size</span>
            <input
              type="range"
              min="0.1"
              max="3"
              step="0.1"
              value={selectedFurniture.scale}
              onChange={(e) => handleScaleChange('uniform', e.target.value)}
              className="scale-slider"
            />
            <span className="scale-value">{selectedFurniture.scale.toFixed(1)}x</span>
          </div>
        </div>
      </div>

      <div className="control-section">
        <label className="control-label">
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
            <path d="M8 2L2 8L8 14L14 8L8 2Z" stroke="currentColor" strokeWidth="1.5" fill="none"/>
          </svg>
          Position
        </label>
        <div className="position-controls">
          <div className="position-info">
            <div className="position-item">
              <span className="position-label">X:</span>
              <span className="position-value">{selectedFurniture.position.x.toFixed(2)}m</span>
            </div>
            <div className="position-item">
              <span className="position-label">Z:</span>
              <span className="position-value">{selectedFurniture.position.z.toFixed(2)}m</span>
            </div>
          </div>
          <div className="position-y-control">
            <span className="position-label">Height (Y):</span>
            <div className="position-y-slider-container">
              <input
                type="range"
                min="0"
                max="3"
                step="0.1"
                value={currentY}
                onChange={handlePositionYChange}
                className="position-y-slider"
              />
              <span className="position-value">{currentY.toFixed(1)}m</span>
            </div>
          </div>
        </div>
      </div>

      <div className="control-actions">
        <button className="delete-btn" onClick={onDelete}>
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
            <path d="M3 4H13M5 4V3C5 2.44772 5.44772 2 6 2H10C10.5523 2 11 2.44772 11 3V4M6 7V11M10 7V11M4 4L5 13C5 13.5523 5.44772 14 6 14H10C10.5523 14 11 13.5523 11 13L12 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
          </svg>
          Delete Furniture
        </button>
      </div>
    </div>
  );
}

// Made with Bob
