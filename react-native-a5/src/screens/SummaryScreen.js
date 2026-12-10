import React, { useState } from 'react';
import PropTypes from 'prop-types';
import AppText from '../components/AppText';
import ChoiceChips from '../components/ChoiceChips';
import { AppPage, Heading, Panel } from '../components/DesignWidgets';
import { useAppStore } from '../state/AppStoreContext';
import { localDate } from '../state/AppStore';

// Pure helper so the summary numbers can be unit tested without rendering
export function buildSummary(store, days) {
  const history = store.history(days);
  const n = store.now();
  const cutoff = localDate(new Date(n.getFullYear(), n.getMonth(), n.getDate() - (days - 1)));
  return {
    history,
    taken: history.filter(([, v]) => v === 'Taken').length,
    symptoms: store.symptoms.filter((s) => localDate(new Date(s.date)) >= cutoff),
  };
}

export default function SummaryScreen({ navigation }) {
  const store = useAppStore();
  const [days, setDays] = useState(7);
  const { history, taken, symptoms } = buildSummary(store, days);
  const onBack = navigation.canGoBack() ? () => navigation.goBack() : undefined;

  return (
    <AppPage title="Appointment summary" onBack={onBack}>
      <ChoiceChips
        label="Date range"
        options={[7, 30].map((n) => ({ label: `Last ${n} days`, value: n }))}
        value={days}
        onChange={setDays}
      />
      <Panel>
        <Heading>Recorded doses</Heading>
        <AppText>{`${taken} taken of ${history.length} recorded doses`}</AppText>
        <AppText>Unrecorded doses are not included in this count.</AppText>
      </Panel>
      <Heading>Current medicines</Heading>
      {store.active.length === 0 && <AppText>No active medicines.</AppText>}
      {store.active.map((m) => (
        <AppText key={m.id}>{`${m.name} • ${m.strength} • ${m.times.join(', ')} • Supply: ${m.supply}`}</AppText>
      ))}
      <Heading>Symptoms</Heading>
      {symptoms.length === 0 && <AppText>No symptoms recorded.</AppText>}
      {symptoms.map((s) => (
        <AppText key={`${s.date}-${s.name}`}>{`${s.name} • ${s.severity} • ${s.notes}`}</AppText>
      ))}
      <Heading>Dose records</Heading>
      {history.length === 0 && <AppText>No doses recorded yet.</AppText>}
      {history.map(([key, value]) => (
        <AppText key={key}>{`${store.doseLabel(key)} • ${value}`}</AppText>
      ))}
      <AppText>
        Allergies and medication changes are not tracked in this build. This summary stays on your device; export and sharing are unavailable.
      </AppText>
    </AppPage>
  );
}

SummaryScreen.propTypes = {
  navigation: PropTypes.shape({
    goBack: PropTypes.func.isRequired,
    canGoBack: PropTypes.func.isRequired,
  }).isRequired,
};
