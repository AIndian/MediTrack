import React, { useState } from 'react';
import PropTypes from 'prop-types';
import AppText from '../components/AppText';
import ChoiceChips from '../components/ChoiceChips';
import FormField from '../components/FormField';
import { ActionButton, AppPage, Heading, Panel } from '../components/DesignWidgets';
import { useAppStore } from '../state/AppStoreContext';
import { validateRequired } from '../utils/validation';

export const SEVERITIES = ['Mild', 'Moderate', 'Severe'];

export default function SymptomsScreen({ navigation }) {
  const store = useAppStore();
  const [name, setName] = useState('');
  const [severity, setSeverity] = useState('Mild');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState(null);
  const [saved, setSaved] = useState(false);
  const onBack = navigation.canGoBack() ? () => navigation.goBack() : undefined;

  const save = () => {
    const problem = validateRequired(name) ? 'Enter a symptom' : null;
    setError(problem);
    setSaved(false);
    if (problem) return;
    store.symptom(name, severity, notes);
    setName('');
    setNotes('');
    setSeverity('Mild');
    setSaved(true);
  };

  return (
    <AppPage title="Symptoms" onBack={onBack}>
      <Panel>
        <FormField label="Symptom" value={name} onChangeText={setName} error={error} />
        <ChoiceChips
          label="Severity"
          options={SEVERITIES.map((s) => ({ label: s, value: s }))}
          value={severity}
          onChange={setSeverity}
        />
        <FormField label="Notes (optional)" value={notes} onChangeText={setNotes} multiline />
        <ActionButton label="Save symptom" onPress={save} />
        {saved && <AppText accessibilityLiveRegion="polite">Symptom saved.</AppText>}
      </Panel>
      <Heading>Recorded symptoms</Heading>
      {store.symptoms.length === 0 && <AppText>No symptoms recorded.</AppText>}
      {store.symptoms.map((s) => (
        <Panel key={`${s.date}-${s.name}`}>
          <AppText>{`${s.name} • ${s.severity}`}</AppText>
          <AppText>{s.date.slice(0, 10)}</AppText>
          {s.notes ? <AppText>{s.notes}</AppText> : null}
        </Panel>
      ))}
    </AppPage>
  );
}

SymptomsScreen.propTypes = {
  navigation: PropTypes.shape({
    goBack: PropTypes.func.isRequired,
    canGoBack: PropTypes.func.isRequired,
  }).isRequired,
};
