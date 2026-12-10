import React from 'react';
import { Card } from './Card.jsx';
import { MedicationSummary } from '../MedicationSummary.jsx';
import { summarize, historyEntries } from '../medication-utils.js';

function Dashboard({ medications }) {
  const stats = summarize(medications);
  const upcoming = medications.filter(m => m.status === 'Upcoming');
  return (
    <>
      <h1 tabIndex={-1} data-page-heading>Dashboard Overview</h1>
      <div className="cards">
        <Card title="Today's Doses">
          <p>{stats.taken} of {stats.total} doses completed ({stats.percent}%)</p>
          <progress value={stats.taken} max={Math.max(stats.total, 1)} aria-label="Doses completed">
            {stats.percent}%
          </progress>
        </Card>
        <Card title="Upcoming Medications">
          {upcoming.length
            ? upcoming.map((m, i) => <p key={`${m.name}-${i}`}>{m.name} — {m.time}</p>)
            : <p>No upcoming doses.</p>}
        </Card>
        <Card title="Missed Doses">
          <p>{stats.missed} missed {stats.missed === 1 ? 'dose' : 'doses'} today</p>
        </Card>
      </div>
    </>
  );
}

function TodaysDoses({ medications, onStatus }) {
  return (
    <>
      <h1 tabIndex={-1} data-page-heading>Today's Doses</h1>
      <div className="cards">
        <Card title="Today's medication schedule">
          {medications.length ? (
            <ul className="plain-list">
              {medications.map((m, i) => (
                <li key={`${m.name}-${i}`}>
                  <span>{m.time} — {m.name} — <strong>{m.status}</strong></span>
                  <span className="row-actions">
                    <button type="button" className="small" disabled={m.status === 'Taken'}
                      onClick={() => onStatus(i, 'Taken')} aria-label={`Mark ${m.name} as taken`}>
                      Taken
                    </button>
                    <button type="button" className="small" disabled={m.status === 'Missed'}
                      onClick={() => onStatus(i, 'Missed')} aria-label={`Mark ${m.name} as missed`}>
                      Missed
                    </button>
                  </span>
                </li>
              ))}
            </ul>
          ) : <p>No medications scheduled.</p>}
        </Card>
      </div>
    </>
  );
}

function Medications({ medications, onRemove }) {
  return (
    <>
      <h1 tabIndex={-1} data-page-heading>Medications</h1>
      <div className="cards">
        <Card title="My Medications">
          <MedicationSummary medications={medications} onRemove={onRemove} />
        </Card>
      </div>
    </>
  );
}

function History({ medications }) {
  const entries = historyEntries(medications);
  return (
    <>
      <h1 tabIndex={-1} data-page-heading>History</h1>
      <div className="cards">
        <Card title="Dose History">
          {entries.length
            ? entries.map((m, i) => <p key={`${m.name}-${i}`}>{m.time} — {m.name} — {m.status}</p>)
            : <p>No doses recorded yet.</p>}
        </Card>
      </div>
    </>
  );
}

function Settings({ about }) {
  return (
    <>
      <h1 tabIndex={-1} data-page-heading>Settings</h1>
      <div className="cards">
        <Card title="Preferences">
          <p>Notifications — Enabled</p>
          <p>Text Size — Large</p>
          <p>High Contrast Mode — Follows your operating system</p>
        </Card>
        <Card title="About">
          <p>{about ? `Version ${about.version} (${about.platform})` : 'Running in browser preview'}</p>
        </Card>
      </div>
    </>
  );
}

export const PAGES = ["Dashboard", "Today's Doses", "Medications", "History", "Settings"];

const VIEWS = {
  'Dashboard': props => <Dashboard {...props} />,
  "Today's Doses": props => <TodaysDoses {...props} />,
  'Medications': props => <Medications {...props} />,
  'History': props => <History {...props} />,
  'Settings': props => <Settings {...props} />
};

export function PageContent({ page, ...props }) {
  return VIEWS[page](props);
}
