import React from 'react';
import PropTypes from 'prop-types';
import AppText from '../components/AppText';
import { ActionButton, AppPage, Heading, Panel } from '../components/DesignWidgets';
import { useAppStore } from '../state/AppStoreContext';
import { createMedicine } from '../models/medicine';
import { normaliseTimes } from '../utils/validation';

export const newId = () => `${Date.now()}${Math.floor(Math.random() * 1000)}`;

export default function MedicineReviewScreen({ navigation, route }) {
  const store = useAppStore();
  const { id, draft } = route.params ?? {};
  const existing = store.medicines.find((m) => m.id === id);
  const onBack = navigation.canGoBack() ? () => navigation.goBack() : undefined;

  if (!draft) {
    return (
      <AppPage title="Review medicine" onBack={onBack}>
        <AppText>Nothing to review. Go back and enter the medicine details.</AppText>
      </AppPage>
    );
  }

  const times = normaliseTimes(draft.times);
  const save = () => {
    store.put(
      createMedicine({
        id: existing?.id ?? newId(),
        name: draft.name.trim(),
        strength: draft.strength.trim(),
        instructions: draft.instructions.trim(),
        times,
        supply: Number.parseInt(draft.supply, 10),
        archived: existing?.archived ?? false,
      }),
    );
    navigation.popTo('Tabs', { screen: 'Medicines' });
  };

  return (
    <AppPage title="Review medicine" onBack={onBack}>
      <AppText>Check these details against your prescription before saving.</AppText>
      <Panel>
        <Heading>{draft.name.trim()}</Heading>
        <AppText>{draft.strength.trim()}</AppText>
        <AppText>{draft.instructions.trim() === '' ? 'No instructions entered' : draft.instructions.trim()}</AppText>
        <AppText>{`Every day at ${times.join(', ')}`}</AppText>
        <AppText>{`Supply: ${Number.parseInt(draft.supply, 10)} doses`}</AppText>
      </Panel>
      <ActionButton label="Save medicine" onPress={save} />
      <ActionButton
        label="Edit details"
        variant="outlined"
        onPress={() => navigation.popTo('MedicineForm', { id, draft })}
      />
    </AppPage>
  );
}

MedicineReviewScreen.propTypes = {
  navigation: PropTypes.shape({
    popTo: PropTypes.func.isRequired,
    goBack: PropTypes.func.isRequired,
    canGoBack: PropTypes.func.isRequired,
  }).isRequired,
  route: PropTypes.shape({ params: PropTypes.object }),
};
