import React from 'react';
import PropTypes from 'prop-types';
import { StyleSheet, Switch, View } from 'react-native';
import AppText from '../components/AppText';
import ChoiceChips from '../components/ChoiceChips';
import { ActionButton, AppPage, Heading, Panel } from '../components/DesignWidgets';
import { useAppStore } from '../state/AppStoreContext';
import { TEXT_SCALES } from '../state/AppStore';
import { colors } from '../theme';

const pct = (v) => `${Math.round(v * 100)}%`;

// "More" tab: text size, shortcuts to Symptoms and Summary, reminders and privacy notes
export default function SettingsScreen({ navigation }) {
  const store = useAppStore();
  return (
    <AppPage title="Settings & sharing">
      <Panel>
        <View style={styles.row}>
          <View style={styles.flex}>
            <AppText style={styles.bold}>Larger text</AppText>
            <AppText style={styles.muted}>Quick switch: 100% or 200%</AppText>
          </View>
          <Switch
            accessibilityLabel="Larger text"
            accessibilityRole="switch"
            value={store.largeText}
            onValueChange={(v) => store.setLargeText(v)}
            trackColor={{ true: colors.primary }}
          />
        </View>
        <AppText>{`Text size: ${pct(store.textScale)}`}</AppText>
        <ChoiceChips
          label="Text size"
          options={TEXT_SCALES.map((v) => ({ label: pct(v), value: v }))}
          value={store.textScale}
          onChange={(v) => store.setTextScale(v)}
        />
        <AppText style={styles.muted}>Your device’s larger text setting still applies.</AppText>
      </Panel>
      <ActionButton label="Symptoms" onPress={() => navigation.navigate('Symptoms')} />
      <ActionButton label="Appointment summary" onPress={() => navigation.navigate('Summary')} />
      <Panel>
        <Heading>Reminders</Heading>
        <AppText>Reminders are off.</AppText>
      </Panel>
      <Panel>
        <Heading>Privacy & sharing</Heading>
        <AppText>Saved on this device. Sharing is off.</AppText>
      </Panel>
      <AppText style={styles.muted}>Prototype storage is not encrypted. Use sample information only.</AppText>
    </AppPage>
  );
}

SettingsScreen.propTypes = {
  navigation: PropTypes.shape({ navigate: PropTypes.func.isRequired }).isRequired,
};

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 48 },
  flex: { flex: 1 },
  bold: { fontWeight: '600' },
  muted: { color: colors.muted },
});
