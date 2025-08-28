import React, { useEffect, useState } from 'react';
import { NavigationContainer, DefaultTheme } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import * as Notifications from 'expo-notifications';
import { Provider as PaperProvider, MD3LightTheme } from 'react-native-paper';

import { supabase } from './src/lib/supabase';
import { registerForPushNotificationsAsync } from './src/lib/notifications';

import HomeScreen from './src/screens/HomeScreen';
import MealTypeScreen from './src/screens/MealTypeScreen';
import FoodLoggerScreen from './src/screens/FoodLoggerScreen';
import SummaryScreen from './src/screens/SummaryScreen';
import SymptomLoggerScreen from './src/screens/SymptomLoggerScreen';
import LoginScreen from './src/screens/LoginScreen';

const Stack = createNativeStackNavigator();

// 🎨 Calm Wellness theme
const theme = {
  ...MD3LightTheme,
  colors: {
    ...MD3LightTheme.colors,
    primary: '#5E9C76',
    secondary: '#88C7A7',
    background: '#F6FBF4',
    surface: '#FFFFFF',
  },
};

// 🧠 Header config
const screenOptions = {
  headerTitleAlign: 'center' as const,
  headerTitleStyle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#2e3d30',
  },
  headerStyle: {
    backgroundColor: '#ffffff',
  },
};

export default function App() {
  const [userId, setUserId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  // 🚪 Auth state & session setup
  useEffect(() => {
    const loadSession = async () => {
      const { data } = await supabase.auth.getSession();
      const session = data.session;

      if (session?.user) {
        setUserId(session.user.id);
        await runStartupTasks(session.user.id);
      }
      setLoading(false);
    };

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      const user = session?.user;
      setUserId(user?.id ?? null);
      if (user) runStartupTasks(user.id);
    });

    loadSession();
    return () => listener.subscription.unsubscribe();
  }, []);

  if (loading) return null;

  return (
    <SafeAreaProvider>
      <PaperProvider theme={theme}>
        <NavigationContainer theme={DefaultTheme}>
          <Stack.Navigator screenOptions={screenOptions}>
            {!userId ? (
              <Stack.Screen
                name="Login"
                component={LoginScreen}
                options={{ headerShown: false }}
              />
            ) : (
              <>
                <Stack.Screen name="Home" component={HomeScreen} options={{ title: 'Welcome' }} />
                <Stack.Screen name="MealType" component={MealTypeScreen} options={{ title: 'Choose Meal Type' }} />
                <Stack.Screen name="FoodLogger" component={FoodLoggerScreen} options={{ title: 'Log a Meal' }} />
                <Stack.Screen name="Summary" component={SummaryScreen} options={{ title: 'Meal Summary' }} />
                <Stack.Screen name="SymptomLogger" component={SymptomLoggerScreen} options={{ title: 'Log a Symptom' }} />
              </>
            )}
          </Stack.Navigator>
        </NavigationContainer>
      </PaperProvider>
    </SafeAreaProvider>
  );
}

// 🔁 Run after login
async function runStartupTasks(user_id: string) {
  try {
    await registerForPushNotificationsAsync();
    await scheduleDueNudges(user_id);
    await scheduleMealReminder(user_id);
  } catch (err) {
    console.error('Startup error:', err);
  }
}

// 🔔 Load nudge notifications
async function scheduleDueNudges(user_id: string) {
  const { data: queue } = await supabase
    .from('nudge_queue')
    .select('id, send_at, template_id (text)')
    .eq('user_id', user_id)
    .eq('sent', false)
    .lte('send_at', new Date().toISOString());

  for (const item of queue || []) {
    await Notifications.scheduleNotificationAsync({
      content: {
        title: 'Flora Balance',
        body: item.template_id.text,
        data: { template_id: item.id },
      },
      trigger: new Date(item.send_at),
    });

    await supabase
      .from('nudge_queue')
      .update({ sent: true })
      .eq('id', item.id);
  }
}

// ⏰ Meal reminder
async function scheduleMealReminder(user_id: string) {
  const { data: meal } = await supabase
    .from('meals')
    .select('created_at')
    .eq('user_id', user_id)
    .order('created_at', { ascending: false })
    .limit(1)
    .single();

  if (
    meal &&
    new Date().getTime() - new Date(meal.created_at).getTime() > 5 * 3600 * 1000
  ) {
    await Notifications.scheduleNotificationAsync({
      content: {
        title: 'Meal Reminder',
        body: 'It’s time to log your next meal 🍽️',
      },
      trigger: { seconds: 60 },
    });
  }
}
