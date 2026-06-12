import React from 'react';
import { GitCompare, Code2, Sparkles } from 'lucide-react';

interface HeaderProps {
  mode: 'quick' | 'full';
  setMode: (mode: 'quick' | 'full') => void;
}

export const Header: React.FC<HeaderProps> = ({ mode, setMode }) => {
  return (
    <header className="header-container">
      <div className="header-logo-row animate-fade-in">
        <div className="header-logo-box">
          <GitCompare size={28} style={{ color: '#ffa116' }} />
        </div>
        <div className="header-title-box">
          <h1>
            <span className="white">Leet</span>
            <span className="gradient-text">Compare</span>
          </h1>
          <p className="header-subtitle">
            Profile Comparator
          </p>
        </div>
      </div>

      <p className="header-desc animate-fade-in" style={{ animationDelay: '0.1s' }}>
        Compare solved problems, difficulty distributions, and contest ratings side-by-side. 
        Analyze overlapping and unique solved questions between two programmers.
      </p>

      {/* Mode Selector */}
      <div 
        className="mode-selector animate-fade-in"
        style={{ animationDelay: '0.2s' }}
      >
        <button
          onClick={() => setMode('quick')}
          className={`mode-btn ${mode === 'quick' ? 'active' : ''}`}
        >
          <Code2 size={15} />
          Quick Stats
        </button>
        
        <button
          onClick={() => setMode('full')}
          className={`mode-btn ${mode === 'full' ? 'active' : ''}`}
        >
          <Sparkles size={15} />
          Full Comparison
        </button>
      </div>
    </header>
  );
};
