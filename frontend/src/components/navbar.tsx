import React from 'react';
import { TabKey } from '../types/booking';

interface Props {
  activeTab: TabKey;
  onSelect: (tab: TabKey) => void;
}

export const Navbar: React.FC<Props> = ({ activeTab, onSelect }) => {
  return (
    <header className="topbar">
      <div className="brand-box">
        <img src="/Public/img/Kastoria_1980.png" alt="Kastoria FC Crest" />
        <div>
          <div className="brand-title">
            KASTORIA FC <span className="brand-tag">EST. 1980 CUP WINNERS</span>
          </div>
          <small style={{ color: '#94a3b8' }}>Official Stadium Ticketing &amp; Club Portal</small>
        </div>
      </div>

      <nav className="nav-tabs">
        <button
          className={`nav-btn ${activeTab === 'club' ? 'active' : ''}`}
          onClick={() => onSelect('club')}
        >
          Η Ομάδα
        </button>
        <button
          className={`nav-btn ${activeTab === 'roster' ? 'active' : ''}`}
          onClick={() => onSelect('roster')}
        >
          Παίκτες &amp; Προπονητής
        </button>
        <button
          className={`nav-btn ${activeTab === 'tickets' ? 'active' : ''}`}
          onClick={() => onSelect('tickets')}
        >
          Εισιτήρια
        </button>
      </nav>
    </header>
  );
};
