import React, { useCallback, useEffect, useRef, useState } from 'react';
import './style.css';
import { initialMedications, updateStatus, removeMedication } from './medication-utils.js';
import { PAGES, PageContent } from './components/Pages.jsx';
import { ModalDialog } from './components/ModalDialog.jsx';
import { HelpDialog, SearchDialog, AddMedicationDialog, ConfirmRemoveDialog } from './components/Dialogs.jsx';

/** Menu / tray actions that simply navigate. */
const ACTION_PAGES = {
  'go-dashboard': 'Dashboard',
  'go-doses': "Today's Doses",
  'go-medications': 'Medications',
  'go-history': 'History',
  'go-settings': 'Settings'
};

/** Decorative icon character: hidden from screen readers so only the text is announced. */
function Glyph({ children }) {
  return <span aria-hidden="true">{children}</span>;
}

/** Up/Down/Home/End move focus between buttons in a vertical or horizontal group. */
export function arrowNavigate(event) {
  const keys = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 };
  const buttons = Array.from(event.currentTarget.querySelectorAll('button'));
  const current = buttons.indexOf(document.activeElement);
  let next;
  if (event.key in keys) next = (current + keys[event.key] + buttons.length) % buttons.length;
  else if (event.key === 'Home') next = 0;
  else if (event.key === 'End') next = buttons.length - 1;
  else return;
  event.preventDefault();
  buttons[next].focus();
}

export function App() {
  const [page, setPage] = useState('Dashboard');
  const [medications, setMedications] = useState(initialMedications);
  const [statusMessage, setStatusMessage] = useState('');
  const [modal, setModal] = useState(null);
  const [about, setAbout] = useState(null);
  const [pendingRemoval, setPendingRemoval] = useState(null);
  const refocusHeading = useRef(false);
  const medicationsRef = useRef(initialMedications);
  const contentRef = useRef(null);
  const firstRender = useRef(true);

  const commit = useCallback(next => {
    medicationsRef.current = next;
    setMedications(next);
  }, []);

  const persist = useCallback(async items => {
    const api = window.meditrackDesktop;
    if (!api) return;
    try {
      await api.saveMedications(items);
      setStatusMessage('Medications saved');
    } catch (error) {
      setStatusMessage(`Save failed: ${error.message}`);
    }
  }, []);

  // Load saved data and app info from the main process (via the preload bridge).
  useEffect(() => {
    let active = true;
    const api = window.meditrackDesktop;
    if (api) {
      api.loadMedications()
        .then(saved => { if (active && Array.isArray(saved)) commit(saved); })
        .catch(error => { if (active) setStatusMessage(`Load failed: ${error.message}`); });
      api.about().then(info => { if (active) setAbout(info); }).catch(() => {});
    }
    return () => { active = false; };
  }, [commit]);

  // Native menu / tray / accelerator actions from the main process.
  useEffect(() => {
    const api = window.meditrackDesktop;
    if (!api) return undefined;
    return api.onAction(action => {
      if (action === 'save') persist(medicationsRef.current);
      else if (ACTION_PAGES[action]) setPage(ACTION_PAGES[action]);
      else setModal(action);
    });
  }, [persist]);

  // In-page Ctrl+F fallback (when running in a plain browser during development).
  useEffect(() => {
    function handleKey(event) {
      if (event.ctrlKey && !event.shiftKey && event.key.toLowerCase() === 'f') {
        event.preventDefault();
        setModal('search');
      }
    }
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, []);

  // After navigating, move focus to the new page heading so screen readers announce it.
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    contentRef.current.querySelector('[data-page-heading]').focus();
  }, [page]);

  function addMedication(medication) {
    const next = [...medicationsRef.current, medication];
    commit(next);
    persist(next);
    setModal(null);
    setPage('Medications');
  }

  function changeStatus(index, status) {
    const next = updateStatus(medicationsRef.current, index, status);
    commit(next);
    persist(next);
  }

  // Deleting user data needs confirmation (WCAG 3.3.4 Error Prevention).
  function requestRemove(index) {
    setPendingRemoval(index);
    setModal('confirm-remove');
  }

  function confirmRemove() {
    const next = removeMedication(medicationsRef.current, pendingRemoval);
    commit(next);
    persist(next);
    refocusHeading.current = true; // the Remove button no longer exists, so focus the page heading
    setModal(null);
  }

  useEffect(() => {
    if (!modal && refocusHeading.current) {
      refocusHeading.current = false;
      contentRef.current.querySelector('[data-page-heading]').focus();
    }
  }, [modal]);

  const closeModal = () => setModal(null);

  function skipToContent(event) {
    event.preventDefault();
    contentRef.current.focus();
  }

  return (
    <>
      <a className="skip-link" href="#content" onClick={skipToContent}>Skip to main content</a>
      <header>MediTrack</header>

      <div className="layout">
        <nav aria-label="Main navigation" onKeyDown={arrowNavigate}>
          {PAGES.map(item => (
            <button
              type="button"
              key={item}
              className={page === item ? 'active' : ''}
              aria-current={page === item ? 'page' : undefined}
              onClick={() => setPage(item)}
            >
              {item}
            </button>
          ))}
        </nav>

        <main>
          <div className="toolbar" role="toolbar" aria-label="Actions" onKeyDown={arrowNavigate}>
            <button type="button" onClick={() => setModal('add')}><Glyph>＋</Glyph> Add Medication</button>
            <button type="button" onClick={() => setModal('search')}><Glyph>⌕</Glyph> Search</button>
            <button type="button" onClick={() => setPage('Dashboard')}><Glyph>⟳</Glyph> Refresh</button>
            <button type="button" onClick={() => setModal('help')}><Glyph>ⓘ</Glyph> Help</button>
          </div>

          <section id="content" ref={contentRef} tabIndex={-1} aria-label="Page content">
            <PageContent
              page={page}
              medications={medications}
              about={about}
              onStatus={changeStatus}
              onRemove={requestRemove}
            />
          </section>

          <div className="status" role="status">
            Ready • {page}{statusMessage ? ` • ${statusMessage}` : ''}
          </div>
        </main>
      </div>

      {modal && (
        <ModalDialog key={modal} titleId="modalTitle" onClose={closeModal}>
          {modal === 'help' && <HelpDialog onClose={closeModal} />}
          {modal === 'search' && <SearchDialog medications={medications} onClose={closeModal} />}
          {modal === 'add' && <AddMedicationDialog onAdd={addMedication} onCancel={closeModal} />}
          {modal === 'confirm-remove' && (
            <ConfirmRemoveDialog
              name={medications[pendingRemoval]?.name}
              onConfirm={confirmRemove}
              onCancel={closeModal}
            />
          )}
        </ModalDialog>
      )}
    </>
  );
}
