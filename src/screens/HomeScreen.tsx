import React, { useMemo } from 'react';
import { View, StyleSheet, Alert } from 'react-native';
import { Button, Surface, Text, useTheme } from 'react-native-paper';
import { useNavigation } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase } from '../lib/supabase';

const tips = [
  '🌿 Tip: Meals rich in fibre and protein reduce your glycaemic load.',
  '💧 Tip: Stay hydrated — it supports digestion and helps regulate cravings.',
  '🧘 Tip: Managing stress can reduce PCOS symptom flares throughout the day.',
];

export default function HomeScreen() {
  const navigation = useNavigation();
  const theme = useTheme();

  const randomTip = useMemo(() => {
    const index = Math.floor(Math.random() * tips.length);
    return tips[index];
  }, []);

  const handleLogout = async () => {
    const { error } = await supabase.auth.signOut();
    await AsyncStorage.removeItem('session'); // ✅ Ensure session is cleared locally too
    if (error) {
      Alert.alert('Logout failed', error.message);
    }
  };

  return (
    <View style={styles.container}>
      <Text variant="headlineMedium" style={styles.title}>
        Welcome to Flora Balance
      </Text>

      <Surface style={styles.tipCard} elevation={3}>
        <Text variant="titleSmall" style={styles.tipText}>
          {randomTip}
        </Text>
      </Surface>

      <View style={styles.buttonGroup}>
        <Button
          mode="contained"
          onPress={() => navigation.navigate('MealType')}
          style={styles.button}
          buttonColor={theme.colors.primary}
        >
          Log Meal
        </Button>

        <Button
          mode="outlined"
          onPress={() => navigation.navigate('SymptomLogger')}
          style={styles.button}
        >
          Log Symptom
        </Button>

        <Button
          mode="text"
          onPress={handleLogout}
          style={[styles.button, { marginTop: 12 }]}
          textColor="#D32F2F"
        >
          Log Out
        </Button>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 24,
    justifyContent: 'center',
    backgroundColor: '#F6FBF4',
  },
  title: {
    textAlign: 'center',
    marginBottom: 20,
    color: '#274B3A',
  },
  tipCard: {
    backgroundColor: '#E3F2E9',
    borderRadius: 12,
    padding: 16,
    marginBottom: 24,
  },
  tipText: {
    color: '#2E5A48',
  },
  buttonGroup: {
    gap: 12,
  },
  button: {
    borderRadius: 8,
  },
});
