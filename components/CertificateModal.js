'use client';
import { useEffect } from 'react';
import Icon from '@/components/Icons';

export default function CertificateModal({ certificate, onClose }) {
  useEffect(() => {
    if (!certificate) return;
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [certificate, onClose]);

  if (!certificate) return null;
  const { image, title } = certificate;

  return (
    <div className="modal-backdrop" onClick={(e) => e.target === e.currentTarget && onClose()} role="dialog" aria-modal="true" aria-label={title}>
      <div className="modal cert-modal">
        <button className="modal-close" onClick={onClose} aria-label="Close">
          <Icon name="close" size={18} />
        </button>
        <span className="tag chip-accent">
          <Icon name="medal" size={13} /> Certificate
        </span>
        <h3>{title}</h3>
        <div className="cert-frame">
          <img src={image} alt={`${title} certificate`} />
        </div>
      </div>
    </div>
  );
}
