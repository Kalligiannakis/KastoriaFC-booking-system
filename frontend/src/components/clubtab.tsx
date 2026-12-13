import React from 'react';
import { ClubInfo } from '../types/booking';

export const ClubTab: React.FC<{ club: ClubInfo | null }> = ({ club }) => {
  if (!club) return <div className="panel">Φόρτωση στοιχείων ομάδας...</div>;

  return (
    <div className="panel grid-2">
      <div>
        <h2 className="section-heading">Ιστορία &amp; Ταυτότητα ({club.name})</h2>
        <p style={{ marginBottom: 12 }}>{club.summary}</p>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.92rem' }}>
          <strong>Χρώματα:</strong> {club.colors.join(' ')} &bull;{' '}
          <strong>Χωρητικότητα Έδρας:</strong> {club.stadium.capacity.toLocaleString('el-GR')} θέσεις
        </p>
      </div>

      <div>
        <h2 className="section-heading">
          Τοποθεσία Γηπέδου
          <a
            href={club.stadium.mapsShortUrl}
            target="_blank"
            rel="noreferrer"
            style={{ fontSize: '0.8rem', color: 'var(--brand-orange)' }}
          >
            Άνοιγμα στο Google Maps ↗
          </a>
        </h2>
        <p style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }}>
          {club.stadium.name} — {club.stadium.address}
        </p>
        <iframe
          className="map-frame"
          title="Δημοτικό Στάδιο Καστοριάς"
          src={club.stadium.mapsEmbedUrl}
          loading="lazy"
        />
      </div>
    </div>
  );
};
