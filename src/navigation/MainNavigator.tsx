// src/navigation/MainNavigator.tsx
import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

import HomeScreen from '../screens/HomeScreen';
import MealTypeScreen from '../screens/MealTypeScreen';
import FoodLoggerScreen from '../screens/FoodLoggerScreen';
import SummaryScreen from '../screens/SummaryScreen';
import SymptomLoggerScreen from '../screens/SymptomLoggerScreen';

const Stack = createNativeStackNavigator();

export default function MainNavigator() {
  return (
    <Stack.Navigator initialRouteName="Home">
      <Stack.Screen name="Home" component={HomeScreen} />
      <Stack.Screen name="MealType" component={MealTypeScreen} />
      <Stack.Screen name="FoodLogger" component={FoodLoggerScreen} />
      <Stack.Screen name="Summary" component={SummaryScreen} />
      <Stack.Screen name="SymptomLogger" component={SymptomLoggerScreen} />
    </Stack.Navigator>
  );
}
