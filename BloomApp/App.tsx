// BloomApp/App.tsx
// Root entry point — wraps everything in providers and NavigationContainer

import React from 'react';
import { StatusBar } from 'expo-status-bar';
import { NavigationContainer } from '@react-navigation/native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { AuthProvider } from './src/context/AuthContext';
import { AppProvider } from './src/context/AppContext';
import { RootNavigator } from './src/navigation';
import DailyPositivityModal from './src/components/DailyPositivityModal';

export default function App() {
  return (
    // GestureHandlerRootView required for react-native-gesture-handler
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <AuthProvider>
          <AppProvider>
            <NavigationContainer>
              <StatusBar style="auto" />
              <RootNavigator />
              {/* Global daily positivity popup */}
              <DailyPositivityModal />
            </NavigationContainer>
          </AppProvider>
        </AuthProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
