import React, { useState } from 'react';
import { makeMedication, searchMedications } from '../medication-utils.js';

export function HelpDialog({ onClose }) {
  return (
    <>
      <h2 id="modalTitle">MediTrack Help</h2>
      <p>Manage medications, review daily doses, and check your history.</p>
      <p>Use the sidebar to navigate. Press Escape to close this dialog.</p>
      <ul className="plain-list">
        <li>Ctrl+N — Add medication</li>
        <li>Ctrl+F — Search medications</li>
        <li>Ctrl+S — Save medications</li>
        <li>Ctrl+1 to Ctrl+5 — Go to a page</li>
        <li>F1 — Help</li>
      </ul>
      <div className="modal-actions">
        <button type="button" className="primary" onClick={onClose}>Close</button>
      </div>
    </>
  );
}

export function SearchDialog({ medications, onClose }) {
  const [query, setQuery] = useState('');
  const [error, setError] = useState('');
  const [results, setResults] = useState(null);

  function submit(event) {
    event.preventDefault();
    const term = query.trim();
    if (!term) {
      setResults(null);
      setError('Please enter a medication name.');
      return;
    }
    setError('');
    setResults(searchMedications(medications, term));
  }

  return (
    <form onSubmit={submit} noValidate>
      <h2 id="modalTitle">Search Medications</h2>
      <label htmlFor="searchText">Medication name</label>
      <input
        id="searchText"
        value={query}
        onChange={event => setQuery(event.target.value)}
        aria-describedby={error ? 'searchError' : undefined}
        aria-invalid={error ? 'true' : undefined}
        placeholder="Search by medication name..."
      />
      {error && <p className="error" id="searchError" role="alert">{error}</p>}
      <div aria-live="polite">
        {results && (results.length
          ? results.map((m, i) => <p key={`${m.name}-${i}`}>{m.name} — {m.dose}</p>)
          : <p>No matching medication found.</p>)}
      </div>
      <div className="modal-actions">
        <button type="button" onClick={onClose}>Close</button>
        <button type="submit" className="primary">Search</button>
      </div>
    </form>
  );
}

export function AddMedicationDialog({ onAdd, onCancel }) {
  const [name, setName] = useState('');
  const [dose, setDose] = useState('');
  const [error, setError] = useState('');

  function submit(event) {
    event.preventDefault();
    try {
      onAdd(makeMedication(name, dose));
    } catch (validationError) {
      setError(validationError.message);
    }
  }

  return (
    <form onSubmit={submit} noValidate>
      <h2 id="modalTitle">Add Medication</h2>
      <label htmlFor="medName">Medication name</label>
      <input
        id="medName"
        value={name}
        onChange={event => setName(event.target.value)}
        aria-required="true"
        aria-invalid={error ? 'true' : undefined}
        aria-describedby={error ? 'addError' : undefined}
      />
      <label htmlFor="medDose">Dosage</label>
      <input
        id="medDose"
        value={dose}
        onChange={event => setDose(event.target.value)}
        placeholder="e.g. 500 mcg"
        aria-required="true"
        aria-invalid={error ? 'true' : undefined}
        aria-describedby={error ? 'addError' : undefined}
      />
      {error && <p className="error" id="addError" role="alert">{error}</p>}
      <div className="modal-actions">
        <button type="button" onClick={onCancel}>Cancel</button>
        <button type="submit" className="primary">Save</button>
      </div>
    </form>
  );
}

export function ConfirmRemoveDialog({ name, onConfirm, onCancel }) {
  return (
    <>
      <h2 id="modalTitle">Remove medication?</h2>
      <p>Remove {name} from your medication list? This cannot be undone.</p>
      <div className="modal-actions">
        <button type="button" onClick={onCancel}>Cancel</button>
        <button type="button" className="primary" onClick={onConfirm}>Remove</button>
      </div>
    </>
  );
}
