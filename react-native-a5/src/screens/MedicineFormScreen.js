import React, { useState } from 'react';
import PropTypes from 'prop-types';
import AppText from '../components/AppText';
import FormField from '../components/FormField';
import { ActionButton, AppPage, Heading, Panel } from '../components/DesignWidgets';
import { useAppStore } from '../state/AppStoreContext';
import { validateMedicine } from '../utils/validation';

// Add or edit a medicine. Saving goes through a Review step first (Flutter parity),
// so a wrong strength or time can be caught before it changes the schedule.
export default function MedicineFormScreen({ navigation, route }) {
  const store = useAppStore();
  const existing = store.medicines.find((m) => m.id === route.params?.id);
  const draft = route.params?.draft;
  const [values, setValues] = useState(() => draft ?? {
    name: existing?.name ?? '',
    strength: existing?.strength ?? '',
    instructions: existing?.instructions ?? '',
    times: existing ? existing.times.join(', ') : '',
    supply: String(existing?.supply ?? 30),
  });
  const [errors, setErrors] = useState({});
  const set = (field) => (text) => setValues((v) => ({ ...v, [field]: text }));
  const onBack = navigation.canGoBack() ? () => navigation.goBack() : undefined;

  const review = () => {
    const found = validateMedicine(values);
    setErrors(found);
    if (Object.keys(found).length === 0) {
      navigation.navigate('MedicineReview', { id: existing?.id, draft: values });
    }
  };

  return (
    <AppPage title={existing ? 'Edit medicine' : 'Add medicine'} onBack={onBack}>
      <AppText>Copy details from your prescription label. Times use the 24-hour clock.</AppText>
      <Panel>
        <Heading>Medicine information</Heading>
        <FormField label="Medicine name" value={values.name} onChangeText={set('name')} error={errors.name} />
        <FormField label="Strength / dosage" value={values.strength} onChangeText={set('strength')} error={errors.strength} />
        <FormField label="Instructions (optional)" value={values.instructions} onChangeText={set('instructions')} multiline />
      </Panel>
      <Panel>
        <Heading>Schedule & supply</Heading>
        <FormField
          label="Daily times (HH:mm, separated by commas)"
          hint="Use times such as 08:00, 18:00"
          value={values.times}
          onChangeText={set('times')}
          error={errors.times}
        />
        <FormField
          label="Supply in doses"
          value={values.supply}
          onChangeText={set('supply')}
          error={errors.supply}
          keyboardType="number-pad"
        />
      </Panel>
      {Object.keys(errors).length > 0 && (
        <AppText accessibilityRole="alert">Please fix the highlighted fields.</AppText>
      )}
      <ActionButton label="Review medicine" onPress={review} />
    </AppPage>
  );
}

MedicineFormScreen.propTypes = {
  navigation: PropTypes.shape({
    navigate: PropTypes.func.isRequired,
    goBack: PropTypes.func.isRequired,
    canGoBack: PropTypes.func.isRequired,
  }).isRequired,
  route: PropTypes.shape({ params: PropTypes.object }),
};
