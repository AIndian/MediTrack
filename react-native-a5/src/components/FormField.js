import React from 'react';
import PropTypes from 'prop-types';
import { StyleSheet, TextInput, View, useWindowDimensions } from 'react-native';
import AppText from './AppText';
import { useTextScale } from '../state/AppStoreContext';
import { colors } from '../theme';

// Labelled text field. The label is visible text (not just a placeholder) and the
// error is announced as an alert, which helps screen-reader users and older adults.
export default function FormField({ label, value, onChangeText, error, hint, multiline, keyboardType }) {
  const appScale = useTextScale();
  const { fontScale } = useWindowDimensions();
  const scale = Math.max(appScale, fontScale);
  return (
    <View style={styles.wrap}>
      <AppText style={styles.label}>{label}</AppText>
      <TextInput
        accessibilityLabel={label}
        accessibilityHint={hint}
        value={value}
        onChangeText={onChangeText}
        multiline={multiline}
        keyboardType={keyboardType}
        allowFontScaling={false}
        style={[styles.input, { fontSize: 16 * scale }, error ? styles.inputError : null]}
      />
      {hint ? <AppText style={styles.hint}>{hint}</AppText> : null}
      {error ? (
        <AppText accessibilityRole="alert" style={styles.error}>{error}</AppText>
      ) : null}
    </View>
  );
}

FormField.propTypes = {
  label: PropTypes.string.isRequired,
  value: PropTypes.string.isRequired,
  onChangeText: PropTypes.func.isRequired,
  error: PropTypes.string,
  hint: PropTypes.string,
  multiline: PropTypes.bool,
  keyboardType: PropTypes.string,
};

const styles = StyleSheet.create({
  wrap: { marginVertical: 8 },
  label: { fontWeight: '600', marginBottom: 4 },
  input: {
    minHeight: 48,
    borderWidth: 1,
    borderColor: colors.muted,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    backgroundColor: colors.surface,
    color: '#1B1B1B',
  },
  inputError: { borderColor: '#B3261E', borderWidth: 2 },
  hint: { color: colors.muted, marginTop: 4 },
  error: { color: '#B3261E', fontWeight: '600', marginTop: 4 },
});
