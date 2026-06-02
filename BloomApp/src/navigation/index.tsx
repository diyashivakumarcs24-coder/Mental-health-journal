// BloomApp/src/navigation/index.tsx
// Root navigation setup: Auth stack + Main tab navigator

import React from 'react';
import { ActivityIndicator, View } from 'react-native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';

import { useAuth } from '../context/AuthContext';
import { THEME } from '../theme';

// Screens
import LoginScreen from '../screens/LoginScreen';
import SignupScreen from '../screens/SignupScreen';
import HomeScreen from '../screens/HomeScreen';
import CommunityScreen from '../screens/CommunityScreen';
import ChatbotScreen from '../screens/ChatbotScreen';
import TasksScreen from '../screens/TasksScreen';
import ProfileScreen from '../screens/ProfileScreen';

// ─── Param Lists ──────────────────────────────────────────────────────────────

export type AuthStackParamList = {
  Login: undefined;
  Signup: undefined;
};

export type MainTabParamList = {
  Home: undefined;
  Community: undefined;
  Chatbot: undefined;
  Tasks: undefined;
  Profile: undefined;
};

export type RootStackParamList = {
  MainTabs: undefined;
};

const AuthStack = createNativeStackNavigator<AuthStackParamList>();
const Tab = createBottomTabNavigator<MainTabParamList>();
const RootStack = createNativeStackNavigator<RootStackParamList>();

// ─── Auth Stack ───────────────────────────────────────────────────────────────

function AuthNavigator() {
  return (
    <AuthStack.Navigator screenOptions={{ headerShown: false }}>
      <AuthStack.Screen name="Login" component={LoginScreen} />
      <AuthStack.Screen name="Signup" component={SignupScreen} />
    </AuthStack.Navigator>
  );
}

// ─── Main Tab Navigator ───────────────────────────────────────────────────────

function MainTabs() {
  const { lang } = useAuth();

  const labels: Record<string, string> = {
    Home:      lang === 'hi' ? 'होम' : lang === 'kn' ? 'ಮನೆ' : 'Home',
    Community: lang === 'hi' ? 'समुदाय' : lang === 'kn' ? 'ಸಮುದಾಯ' : 'Community',
    Chatbot:   'Bloom AI',
    Tasks:     lang === 'hi' ? 'कार्य' : lang === 'kn' ? 'ಕಾರ್ಯಗಳು' : 'Tasks',
    Profile:   lang === 'hi' ? 'प्रोफ़ाइल' : lang === 'kn' ? 'ಪ್ರೊಫೈಲ್' : 'Profile',
  };

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: THEME.colors.primary,
        tabBarInactiveTintColor: THEME.colors.gray400,
        tabBarStyle: {
          backgroundColor: THEME.colors.white,
          borderTopColor: THEME.colors.border,
          borderTopWidth: 1,
          paddingBottom: 6,
          paddingTop: 4,
          height: 60,
        },
        tabBarLabelStyle: {
          fontSize: 10,
          fontWeight: '600',
        },
        tabBarIcon: ({ focused, color, size }) => {
          const icons: Record<string, { active: string; inactive: string }> = {
            Home:      { active: 'home',               inactive: 'home-outline' },
            Community: { active: 'people',             inactive: 'people-outline' },
            Chatbot:   { active: 'sparkles',           inactive: 'sparkles-outline' },
            Tasks:     { active: 'checkbox',           inactive: 'checkbox-outline' },
            Profile:   { active: 'person-circle',      inactive: 'person-circle-outline' },
          };
          const icon = icons[route.name];
          const name = focused ? icon?.active : icon?.inactive;
          return <Ionicons name={(name ?? 'ellipse') as any} size={size} color={color} />;
        },
      })}
    >
      <Tab.Screen name="Home"      component={HomeScreen}      options={{ tabBarLabel: labels.Home }}      />
      <Tab.Screen name="Community" component={CommunityScreen} options={{ tabBarLabel: labels.Community }} />
      <Tab.Screen name="Chatbot"   component={ChatbotScreen}   options={{ tabBarLabel: labels.Chatbot }}   />
      <Tab.Screen name="Tasks"     component={TasksScreen}     options={{ tabBarLabel: labels.Tasks }}     />
      <Tab.Screen name="Profile"   component={ProfileScreen}   options={{ tabBarLabel: labels.Profile }}   />
    </Tab.Navigator>
  );
}

// ─── Main Stack ───────────────────────────────────────────────────────────────

function MainNavigator() {
  return (
    <RootStack.Navigator screenOptions={{ headerShown: false }}>
      <RootStack.Screen name="MainTabs" component={MainTabs} />
    </RootStack.Navigator>
  );
}

// ─── Root Navigator ───────────────────────────────────────────────────────────

export function RootNavigator() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: THEME.colors.primaryLight }}>
        <ActivityIndicator size="large" color={THEME.colors.primary} />
      </View>
    );
  }

  return user ? <MainNavigator /> : <AuthNavigator />;
}
