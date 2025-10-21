// EtralisSpinner.jsx
import React from 'react';

const EtralisSpinner = ({ 
  variant = 'dual', 
  size = 'medium',
  className = '' 
}) => {
  // Styles intégrés directement dans le composant
  const styles = `
    .etralis-spinner {
      display: inline-flex;
      align-items: center;
      justify-content: center;
    }

    /* Tailles */
    .spinner-small { 
      transform: scale(0.75); 
    }
    .spinner-medium { 
      transform: scale(1); 
    }
    .spinner-large { 
      transform: scale(1.25); 
    }

    /* 1. SPINNER "CORE" */
    .core-spinner {
      width: 32px;
      height: 32px;
      animation: core-spin 1.8s linear infinite;
    }

    .core-spinner ellipse {
      fill: url(#coreGradient);
      animation: core-pulse 2.4s ease-in-out infinite;
    }

    @keyframes core-spin {
      0% { transform: rotate(0deg); }
      100% { transform: rotate(360deg); }
    }

    @keyframes core-pulse {
      0%, 100% { opacity: 0.7; }
      50% { opacity: 1; }
    }

    /* 2. SPINNER "ORBE" */
    .orb-spinner {
      width: 36px;
      height: 36px;
      position: relative;
    }

    .orb-spinner::before {
      content: '';
      position: absolute;
      top: 0;
      left: 0;
      right: 0;
      bottom: 0;
      border: 2px solid transparent;
      border-top: 2px solid #00EB00;
      border-radius: 50%;
      animation: orb-rotate 1.2s linear infinite;
    }

    @keyframes orb-rotate {
      0% { transform: rotate(0deg); }
      100% { transform: rotate(360deg); }
    }

    /* 3. SPINNER "DUAL" */
    .dual-spinner {
      width: 32px;
      height: 32px;
      position: relative;
    }

    .dual-spinner .spinner-dot {
      position: absolute;
      width: 6px;
      height: 6px;
      border-radius: 50%;
      animation: dual-orbit 1.6s linear infinite;
    }

    .dual-spinner .spinner-dot:nth-child(1) {
      background: #00EB00;
      top: 0;
      left: 50%;
      transform: translateX(-50%);
    }

    .dual-spinner .spinner-dot:nth-child(2) {
      background: #FA6052;
      bottom: 0;
      left: 50%;
      transform: translateX(-50%);
      animation-delay: -0.8s;
    }

    @keyframes dual-orbit {
      0% { transform: translateX(-50%) rotate(0deg) translateY(16px) rotate(0deg); }
      100% { transform: translateX(-50%) rotate(360deg) translateY(16px) rotate(-360deg); }
    }

    /* 4. SPINNER "PULSE" */
    .pulse-spinner {
      width: 28px;
      height: 28px;
      background: conic-gradient(from 90deg, #00EB00, #FA6052, #00EB00);
      border-radius: 50%;
      animation: pulse-scale 1.5s ease-in-out infinite;
      position: relative;
    }

    .pulse-spinner::before {
      content: '';
      position: absolute;
      top: 2px;
      left: 2px;
      right: 2px;
      bottom: 2px;
      background: #1a1a1a;
      border-radius: 50%;
    }

    @keyframes pulse-scale {
      0%, 100% { transform: scale(1); opacity: 0.8; }
      50% { transform: scale(1.1); opacity: 1; }
    }

    /* 5. SPINNER "WAVE" */
    .wave-spinner {
      width: 34px;
      height: 34px;
      position: relative;
    }

    .wave-spinner .wave-ring {
      position: absolute;
      top: 0;
      left: 0;
      right: 0;
      bottom: 0;
      border: 2px solid transparent;
      border-radius: 50%;
      animation: wave-expand 1.8s linear infinite;
    }

    .wave-spinner .wave-ring:nth-child(1) { border-color: #00EB00; animation-delay: 0s; }
    .wave-spinner .wave-ring:nth-child(2) { border-color: #FA6052; animation-delay: 0.6s; }
    .wave-spinner .wave-ring:nth-child(3) { border-color: #ffffff; animation-delay: 1.2s; }

    @keyframes wave-expand {
      0% { transform: scale(0.3); opacity: 1; }
      100% { transform: scale(1); opacity: 0; }
    }

    /* 6. SPINNER "DASH" */
    .dash-spinner {
      width: 32px;
      height: 32px;
      position: relative;
    }

    .dash-spinner .dash-segment {
      position: absolute;
      width: 8px;
      height: 2px;
      background: #00EB00;
      border-radius: 1px;
      animation: dash-rotate 1.4s linear infinite;
    }

    .dash-spinner .dash-segment:nth-child(1) { top: 4px; left: 50%; transform: translateX(-50%); animation-delay: 0s; }
    .dash-spinner .dash-segment:nth-child(2) { top: 50%; right: 4px; transform: translateY(-50%) rotate(90deg); animation-delay: 0.2s; }
    .dash-spinner .dash-segment:nth-child(3) { bottom: 4px; left: 50%; transform: translateX(-50%); animation-delay: 0.4s; }
    .dash-spinner .dash-segment:nth-child(4) { top: 50%; left: 4px; transform: translateY(-50%) rotate(90deg); animation-delay: 0.6s; }

    @keyframes dash-rotate {
      0%, 100% { opacity: 0.3; }
      50% { opacity: 1; }
    }

    /* 7. SPINNER "BOUNCE" */
    .bounce-spinner {
      width: 36px;
      height: 36px;
      display: flex;
      justify-content: center;
      align-items: center;
      gap: 4px;
    }

    .bounce-spinner .bounce-dot {
      width: 6px;
      height: 6px;
      border-radius: 50%;
      animation: bounce 1.4s ease-in-out infinite;
    }

    .bounce-spinner .bounce-dot:nth-child(1) { background: #00EB00; animation-delay: 0s; }
    .bounce-spinner .bounce-dot:nth-child(2) { background: #FA6052; animation-delay: 0.2s; }
    .bounce-spinner .bounce-dot:nth-child(3) { background: #ffffff; animation-delay: 0.4s; }

    @keyframes bounce {
      0%, 80%, 100% { transform: translateY(0); }
      40% { transform: translateY(-8px); }
    }

    /* 8. SPINNER "CHASE" */
    .chase-spinner {
      width: 32px;
      height: 32px;
      position: relative;
      animation: chase-rotate 2s linear infinite;
    }

    .chase-spinner .chase-dot {
      position: absolute;
      width: 6px;
      height: 6px;
      background: #00EB00;
      border-radius: 50%;
      animation: chase-scale 2s ease-in-out infinite;
    }

    .chase-spinner .chase-dot:nth-child(1) { top: 0; left: 50%; transform: translateX(-50%); animation-delay: 0s; }
    .chase-spinner .chase-dot:nth-child(2) { top: 50%; right: 0; transform: translateY(-50%); animation-delay: 0.25s; }
    .chase-spinner .chase-dot:nth-child(3) { bottom: 0; left: 50%; transform: translateX(-50%); animation-delay: 0.5s; }
    .chase-spinner .chase-dot:nth-child(4) { top: 50%; left: 0; transform: translateY(-50%); animation-delay: 0.75s; }

    @keyframes chase-rotate {
      0% { transform: rotate(0deg); }
      100% { transform: rotate(360deg); }
    }

    @keyframes chase-scale {
      0%, 100% { transform: translateX(-50%) scale(0.8); opacity: 0.5; }
      50% { transform: translateX(-50%) scale(1.2); opacity: 1; }
    }
  `;

  // Injection des styles
  React.useEffect(() => {
    const styleElement = document.createElement('style');
    styleElement.textContent = styles;
    document.head.appendChild(styleElement);

    return () => {
      document.head.removeChild(styleElement);
    };
  }, []);

  const sizeClass = `spinner-${size}`;
  
  return (
    <div className={`etralis-spinner ${variant}-spinner ${sizeClass} ${className}`}>
      {renderSpinnerContent(variant)}
    </div>
  );
};

// Fonction pour rendre le contenu selon la variante
const renderSpinnerContent = (variant) => {
  switch (variant) {
    case 'core':
      return (
        <svg viewBox="0 0 1386 1206" fill="none" xmlns="http://www.w3.org/2000/svg">
          <ellipse cx="692.396" cy="680.767" rx="346.218" ry="349.981" fill="url(#coreGradient)"/>
          <defs>
            <linearGradient id="coreGradient" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#00EB00"/>
              <stop offset="100%" stopColor="#FA6052"/>
            </linearGradient>
          </defs>
        </svg>
      );
    
    case 'orb':
      return null;
    
    case 'dual':
      return (
        <>
          <div className="spinner-dot"></div>
          <div className="spinner-dot"></div>
        </>
      );
    
    case 'pulse':
      return null;
    
    case 'wave':
      return (
        <>
          <div className="wave-ring"></div>
          <div className="wave-ring"></div>
          <div className="wave-ring"></div>
        </>
      );
    
    case 'dash':
      return (
        <>
          <div className="dash-segment"></div>
          <div className="dash-segment"></div>
          <div className="dash-segment"></div>
          <div className="dash-segment"></div>
        </>
      );
    
    case 'bounce':
      return (
        <>
          <div className="bounce-dot"></div>
          <div className="bounce-dot"></div>
          <div className="bounce-dot"></div>
        </>
      );
    
    case 'chase':
      return (
        <>
          <div className="chase-dot"></div>
          <div className="chase-dot"></div>
          <div className="chase-dot"></div>
          <div className="chase-dot"></div>
        </>
      );
    
    default:
      return (
        <>
          <div className="chase-dot"></div>
          <div className="chase-dot"></div>
          <div className="chase-dot"></div>
          <div className="chase-dot"></div>
        </>
      );
  }
};

export default EtralisSpinner;