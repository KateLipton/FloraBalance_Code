import React, { useState } from 'react';
import { View, StyleSheet, Alert } from 'react-native';
import { Text, Button, Surface, useTheme } from 'react-native-paper';
import { supabase } from '../lib/supabase';

export default function MealTypeScreen({ navigation }) {
  const [mealType, setMealType] = useState('breakfast');
  const theme = useTheme();

  const mealOptions = ['breakfast', 'lunch', 'dinner', 'snack'];

  const handleNext = async () => {
    const { data, error } = await supabase.auth.getUser();
    const user_id = data?.user?.id;

    if (error || !user_id) {
      Alert.alert('Error', 'No logged-in user found.');
      return;
    }

    navigation.navigate('FoodLogger', { mealType, user_id });
  };

  return (
    <View style={styles.container}>
      <Text variant="headlineSmall" style={styles.title}>
        Select Meal Type
      </Text>

      <Surface style={styles.card} elevation={3}>
        {mealOptions.map((type) => (
          <Button
            key={type}
            mode={mealType === type ? 'contained' : 'outlined'}
            onPress={() => setMealType(type)}
            style={[
              styles.mealButton,
              mealType === type && { backgroundColor: '#6BA57B' },
            ]}
            labelStyle={{ textTransform: 'capitalize' }}
          >
            {type}
          </Button>
        ))}
      </Surface>

      <Button
        mode="contained"
        onPress={handleNext}
        style={styles.nextButton}
        buttonColor={theme.colors.primary}
      >
        Next
      </Button>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F6FBF4',
    padding: 24,
    justifyContent: 'center',
  },
  title: {
    textAlign: 'center',
    color: '#274B3A',
    marginBottom: 20,
  },
  card: {
    backgroundColor: '#E3F2E9',
    borderRadius: 12,
    padding: 16,
    marginBottom: 30,
  },
  mealButton: {
    marginVertical: 6,
    borderRadius: 8,
  },
  nextButton: {
    borderRadius: 8,
    marginTop: 10,
  },
});
