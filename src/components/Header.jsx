import React from 'react';
import './Header.css';
import acaiLogo from '../assets/acaiLogo.png';

export default function Header({ currentStage }) {
  const stages = [
    { number: 1, label: 'ROOM', active: currentStage >= 1 },
    { number: 2, label: 'FURNITURE', active: currentStage >= 2 },
    { number: 3, label: 'STUDIO', active: currentStage >= 3 }
  ];

  return (
    <header className="header">
      <div className="header-content">
        <div className="logo">
          <img src={acaiLogo} alt="Acai Logo" className="logo-image" />
          <span className="logo-tagline">AI Design Studio</span>
        </div>
        
        <nav className="stage-nav">
          {stages.map((stage, index) => (
            <React.Fragment key={stage.number}>
              <div className={`stage-item ${stage.active ? 'active' : ''} ${currentStage === stage.number ? 'current' : ''}`}>
                <span className="stage-label">{stage.label}</span>
              </div>
              {index < stages.length - 1 && (
                <div className={`stage-arrow ${stage.active ? 'active' : ''}`}>→</div>
              )}
            </React.Fragment>
          ))}
        </nav>
      </div>
    </header>
  );
}

// Made with Bob
