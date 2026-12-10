import React from 'react';
import PropTypes from 'prop-types';
import { StyleSheet, View } from 'react-native';
import AppText from '../components/AppText';
import { ActionButton, AppPage, Panel, StatusBadge } from '../components/DesignWidgets';
import { useAppStore } from '../state/AppStoreContext';
import { STATUSES } from '../state/AppStore';

// Last 30 days of recorded doses. Each entry can be corrected, because older adults
// often tap the wrong button and need a calm way to fix it.
export default function HistoryScreen() {
  const store = useAppStore();
  const history = store.history(30);
  return (
    <AppPage title="Dose history">
      <AppText>Last 30 days • Select a status to correct an entry.</AppText>
      {history.length === 0 && <AppText>No doses recorded yet.</AppText>}
      {history.map(([key, value]) => (
        <Panel key={key}>
          <AppText style={styles.label}>{store.doseLabel(key)}</AppText>
          <StatusBadge status={value} />
          <View>
            {STATUSES.filter((s) => s !== value).map((status) => (
              <ActionButton
                key={status}
                variant="outlined"
                label={`Set ${store.doseLabel(key)} to ${status}`}
                onPress={() => store.record(key, status)}
              />
            ))}
          </View>
        </Panel>
      ))}
    </AppPage>
  );
}

HistoryScreen.propTypes = {
  navigation: PropTypes.object,
};

const styles = StyleSheet.create({ label: { fontWeight: '700' } });
