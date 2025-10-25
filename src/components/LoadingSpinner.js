// LoadingSpinner.jsx avec PropTypes
import React from 'react';
import PropTypes from 'prop-types';

const LoadingSpinner = ({ 
  size = 100,
  text = "Loading...",
  textColor = "#000",
  animationDuration = 3,
  className = "",
  center = false
}) => {
  const styles = `
    @keyframes spinner {
      100% {
        transform: rotate(3600deg);
      }
    }

    .loading-container {
      margin: 0 auto;
      text-align: center;
      position: ${center ? 'absolute' : 'relative'};
      display: inline-flex;
      flex-direction: column;
      align-items: center;
      gap: 20px;
      ${center ? `
        top: 50%;
        left: 50%;
        transform: translate(-50%, -50%);
      ` : ''}
    }

    .spinner {
      display: inline-block;
      background: url('http://i.imgur.com/oSHLAzp.png') center center;
      background-size: contain;
      transition-origin: 50% 50%;
      animation: spinner ${animationDuration}s infinite alternate ease-in-out;
    }

    .spinner-center {
      display: inline-block;
      position: absolute;
      width: 100%;
      height: 100%;
      background: url('http://i.imgur.com/u0BC2ZR.png') center center;
      background-size: contain;
      content: '';
      top: 0;
      left: 0;
    }

    .spinner-wrapper {
      position: relative;
      display: inline-block;
    }

    .loading-text {
      position: relative;
      z-index: 1;
      font-size: ${size / 66.67}rem;
      font-family: "Comic Sans MS", cursive, sans-serif;
      color: ${textColor};
    }
  `;

  React.useEffect(() => {
    const styleElement = document.createElement('style');
    styleElement.textContent = styles;
    document.head.appendChild(styleElement);

    return () => {
      document.head.removeChild(styleElement);
    };
  }, [animationDuration, textColor, size, center]);

  return (
    <div className={`loading-container ${className}`}>
      <div className="spinner-wrapper">
        <div 
          className="spinner" 
          style={{ 
            width: `${size}px`, 
            height: `${size}px` 
          }}
        ></div>
        <div 
          className="spinner-center"
          style={{ 
            width: `${size}px`, 
            height: `${size}px`,
            marginLeft: `-${size}px`
          }}
        ></div>
      </div>
      {text && (
        <div 
          className="loading-text"
          style={{ color: textColor }}
        >
          {text}
        </div>
      )}
    </div>
  );
};

// Définition des PropTypes
LoadingSpinner.propTypes = {
  size: PropTypes.number,
  text: PropTypes.string,
  textColor: PropTypes.string,
  animationDuration: PropTypes.number,
  className: PropTypes.string,
  center: PropTypes.bool
};

export default LoadingSpinner;