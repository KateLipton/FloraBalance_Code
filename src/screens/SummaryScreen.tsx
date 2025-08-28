import React, { useEffect, useState } from 'react';
import { View, Text, Button, StyleSheet, Alert } from 'react-native';
import { supabase } from '../lib/supabase';
import { estimateGrams } from '../utils/estimateGrams';
import { getGlycaemicNudge } from '../utils/getGlycaemicNudge';

export default function SummaryScreen({ route, navigation }) {
  const { mealId, totals, ingredients, mealType } = route.params;
  const [nudge, setNudge] = useState(null);
  const [userId, setUserId] = useState(null);

  useEffect(() => {
    const init = async () => {
      const { data: userData } = await supabase.auth.getUser();
      setUserId(userData?.user?.id || null);
    };
    init();
  }, []);

  useEffect(() => {
    const loadNudges = async () => {
      const { data: templates, error: templateError } = await supabase
        .from('nudge_templates')
        .select('*');

      if (templateError || !templates) {
        console.error('Template fetch error:', templateError?.message);
        return;
      }

      const nudgeChoice = getGlycaemicNudge(totals, mealType, ingredients);
      let chosenNudge;

      if (nudgeChoice.key) {
        chosenNudge = templates.find(
          (t) => t.category === nudgeChoice.category && t.key === nudgeChoice.key
        );
      } else {
        chosenNudge = templates.find(
          (t) => t.category === nudgeChoice.category
        );
      }

      if (chosenNudge?.id && mealId) {
        const { error: updateError } = await supabase
          .from('meals')
          .update({ nudge_template_id: chosenNudge.id })
          .eq('id', mealId)
          .eq('user_id', userId);

        if (updateError) {
          console.error('Failed to save nudge_template_id:', updateError.message);
        }
      }

      setNudge(chosenNudge);
    };

    if (userId) loadNudges();
  }, [userId]);

  const submitFeedback = async (liked) => {
    if (!nudge?.id || !mealId) {
      Alert.alert('Missing meal or nudge data.');
      return;
    }

    const { error } = await supabase
      .from('meals')
      .update({ nudge_liked: liked })
      .eq('id', mealId)
      .eq('user_id', userId);

    if (error) {
      console.error('Feedback update failed:', error.message);
      Alert.alert('Feedback failed', error.message);
    } else {
      Alert.alert('Thanks for your feedback!');
      navigation.reset({ index: 0, routes: [{ name: 'Home' }] });
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.heading}>Meal Summary</Text>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>What You Ate</Text>
        {ingredients.map((item, index) => (
          <Text key={index} style={styles.stat}>
            🍽 {item.name} — {item.original || 'N/A'} ({estimateGrams(item.original)})
          </Text>
        ))}
      </View>

      {nudge && (
        <View style={styles.nudgeBox}>
          <Text style={styles.sectionTitle}>Suggestion</Text>
          <Text style={styles.nudgeText}>💡 {nudge.text}</Text>
          <View style={styles.feedbackRow}>
            <Button title="Accept" onPress={() => submitFeedback(true)} color="#4f8a65" />
            <Button title="Reject" onPress={() => submitFeedback(false)} color="#a65b5b" />
          </View>
        </View>
      )}

      <View style={styles.buttonRow}>
        <Button
          title="Log Another Meal"
          onPress={() => navigation.reset({ index: 0, routes: [{ name: 'MealType' }] })}
          color="#4f8a65"
        />
        <Button
          title="Back to Home"
          onPress={() => navigation.reset({ index: 0, routes: [{ name: 'Home' }] })}
          color="#6e8d82"
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 24,
    backgroundColor: '#f3f8f2',
    flex: 1,
  },
  heading: {
    fontSize: 26,
    fontWeight: '700',
    marginBottom: 20,
    color: '#2e3d30',
  },
  section: {
    marginBottom: 30,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 10,
    color: '#3e5e4f',
  },
  stat: {
    fontSize: 16,
    marginBottom: 6,
    color: '#333',
  },
  nudgeBox: {
    backgroundColor: '#f5fbd7',
    padding: 16,
    borderRadius: 12,
    borderColor: '#e6efc2',
    borderWidth: 1,
    marginBottom: 24,
  },
  nudgeText: {
    fontSize: 16,
    marginBottom: 16,
    color: '#4d4d2d',
  },
  feedbackRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
  },
  buttonRow: {
    marginTop: 20,
    gap: 10,
  },
});
