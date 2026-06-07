import React from 'react';

export default function Pagination({ currentPage, totalPages, totalItems, limit, onPageChange }) {
  if (totalPages <= 1) return null;

  const start = (currentPage - 1) * limit + 1;
  const end   = Math.min(currentPage * limit, totalItems);

  // Build page numbers: always show first, last, current ±1
  const pages = new Set([1, totalPages, currentPage, currentPage - 1, currentPage + 1]
    .filter(p => p >= 1 && p <= totalPages));
  const sorted = [...pages].sort((a, b) => a - b);

  // Insert '...' gaps
  const withEllipsis = [];
  sorted.forEach((p, i) => {
    if (i > 0 && p - sorted[i - 1] > 1) withEllipsis.push('...');
    withEllipsis.push(p);
  });

  return (
    <div>
      <div className="pagination-wrap">
        <button className="pg-btn" onClick={() => onPageChange(currentPage - 1)} disabled={currentPage === 1}>
          ← Prev
        </button>

        {withEllipsis.map((p, i) =>
          p === '...'
            ? <span key={`e${i}`} style={{ color:'var(--muted)', fontSize:'0.82rem', padding:'0 2px' }}>…</span>
            : <button key={p} className={`pg-btn${p === currentPage ? ' active' : ''}`}
                onClick={() => onPageChange(p)}>{p}</button>
        )}

        <button className="pg-btn" onClick={() => onPageChange(currentPage + 1)} disabled={currentPage === totalPages}>
          Next →
        </button>
      </div>
      <p className="pg-info">Showing {start}–{end} of {totalItems}</p>
    </div>
  );
}