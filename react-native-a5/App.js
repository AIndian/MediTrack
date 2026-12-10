import React, { useEffect, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { MaterialIcons } from '@expo/vector-icons';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AppStore } from './src/state/AppStore';
import { AppStoreProvider, useTextScale } from './src/state/AppStoreContext';
import { colors } from './src/theme';
import { seedIfEmpty } from './src/state/sampleData';
import TodayScreen from './src/screens/TodayScreen';
import DoseScreen from './src/screens/DoseScreen';
import MedicineDetailsScreen from './src/screens/MedicineDetailsScreen';
import MedicinesScreen from './src/screens/MedicinesScreen';
import MedicineFormScreen from './src/screens/MedicineFormScreen';
import MedicineReviewScreen from './src/screens/MedicineReviewScreen';
import HistoryScreen from './src/screens/HistoryScreen';
import SymptomsScreen from './src/screens/SymptomsScreen';
import SummaryScreen from './src/screens/SummaryScreen';
import SettingsScreen from './src/screens/SettingsScreen';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

// Same four destinations as the Flutter NavigationBar: Today, Medicines, History, More
export const TABS = [
  { name: 'Today', component: TodayScreen, icon: 'today' },
  { name: 'Medicines', component: MedicinesScreen, icon: 'medication' },
  { name: 'History', component: HistoryScreen, icon: 'history' },
  { name: 'More', component: SettingsScreen, icon: 'more-horiz' },
];

export function HomeTabs() {
  const scale = useTextScale();
  return (
    <Tab.Navigator
      screenOptions={({ route }) => {
        const index = TABS.findIndex((t) => t.name === route.name);
        return {
          headerShown: false,
          tabBarActiveTintColor: colors.primary,
          tabBarInactiveTintColor: colors.muted,
          tabBarLabelStyle: { fontSize: 13 * Math.min(scale, 1.3), fontWeight: '600' },
          tabBarStyle: { minHeight: 64 },
          tabBarItemStyle: { minHeight: 48 },
          tabBarAccessibilityLabel: `${route.name}, tab ${index + 1} of ${TABS.length}`,
          tabBarIcon: ({ color, size }) => (
            <MaterialIcons name={TABS[index].icon} color={color} size={size} />
          ),
        };
      }}
    >
      {TABS.map((t) => (
        <Tab.Screen key={t.name} name={t.name} component={t.component} />
      ))}
    </Tab.Navigator>
  );
}

export function AppNavigator() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="Tabs" component={HomeTabs} />
      <Stack.Screen name="Dose" component={DoseScreen} />
      <Stack.Screen name="MedicineDetails" component={MedicineDetailsScreen} />
      <Stack.Screen name="MedicineForm" component={MedicineFormScreen} />
      <Stack.Screen name="MedicineReview" component={MedicineReviewScreen} />
      <Stack.Screen name="Symptoms" component={SymptomsScreen} />
      <Stack.Screen name="Summary" component={SummaryScreen} />
    </Stack.Navigator>
  );
}

export default function App() {
  const [store, setStore] = useState(null);

  useEffect(() => {
    AppStore.load(AsyncStorage).then((loaded) => {
      if (__DEV__) seedIfEmpty(loaded); // demo data in development only
      setStore(loaded);
    });
  }, []);

  if (!store) {
    return (
      <View style={{ flex: 1, justifyContent: 'center' }}>
        <ActivityIndicator accessibilityLabel="Loading" />
      </View>
    );
  }

  return (
    <SafeAreaProvider>
      <AppStoreProvider store={store}>
        <NavigationContainer>
          <AppNavigator />
        </NavigationContainer>
      </AppStoreProvider>
    </SafeAreaProvider>
  );
}
