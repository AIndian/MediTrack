import React from 'react';

/** List of medications. When `onRemove` is supplied each row gets a Remove button. */
export function MedicationSummary({ medications, onRemove }) {
  if (!medications.length) return <p>No medications added yet.</p>;
  return (
    <ul aria-label="Medication list" className="plain-list">
      {medications.map((m, i) => (
        <li key={`${m.name}-${i}`}>
          <span>{m.name} — {m.dose}</span>
          {onRemove && (
            <button type="button" className="small" onClick={() => onRemove(i)} aria-label={`Remove ${m.name}`}>
              Remove
            </button>
          )}
        </li>
      ))}
    </ul>
  );
}
