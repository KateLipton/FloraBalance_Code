import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  Pressable,
  Modal,
  Alert,
  StyleSheet,
  Keyboard,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { supabase } from '../lib/supabase';
import { compute } from '../utils/nutrition';
import { estimateGrams } from '../utils/estimateGrams';
import { portionTypes } from '../constants/portions';
import { Button } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

export default function FoodLoggerScreen({ route, navigation }) {
  const { mealType, user_id } = route.params;
  const [query, setQuery] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const [selectedFood, setSelectedFood] = useState(null);
  const [amount, setAmount] = useState('');
  const [portion, setPortion] = useState(portionTypes[0]);
  const [modalVisible, setModalVisible] = useState(false);
  const [ingredients, setIngredients] = useState([]);
  const [editingIndex, setEditingIndex] = useState(null);
  const [infoVisible, setInfoVisible] = useState(false);

  useEffect(() => {
    const fetchSuggestions = async () => {
      if (query.length < 2) {
        setSuggestions([]);
        return;
      }
      const { data } = await supabase
        .from('foods')
        .select('*')
        .ilike('name', `%${query}%`)
        .limit(8);
      setSuggestions(data || []);
    };
    fetchSuggestions();
  }, [query]);

  const resetModal = () => {
    setAmount('');
    setPortion(portionTypes[0]);
    setSelectedFood(null);
    setEditingIndex(null);
    setQuery('');
    setSuggestions([]);
  };

  const getFilteredPortions = () => {
    if (!selectedFood) return [];

    let allowed = selectedFood.portion_options;

    if (!allowed || allowed.length === 0) {
      return portionTypes.filter((p) => p.label === 'g');
    }

    if (typeof allowed === 'string') {
      allowed = allowed.split(',').map((s) => s.trim());
    }

    if (!allowed.includes('g')) {
      allowed.push('g');
    }

    return portionTypes.filter((p) => allowed.includes(p.label));
  };

  const addIngredientConfirmed = () => {
    const parsedAmount = parseFloat(amount);

    const entry = {
      foodId: selectedFood.id,
      food: selectedFood,
      name: selectedFood.name,
      amount: parsedAmount,
      portion,
      original: `${amount} ${portion.label}`,
    };

    const newList = [...ingredients];
    if (editingIndex !== null) {
      newList[editingIndex] = entry;
    } else {
      newList.push(entry);
    }

    setIngredients(newList);
    setModalVisible(false);
    resetModal();
  };

  const handleAddIngredient = () => {
    const parsedAmount = parseFloat(amount);

    if (!selectedFood || !parsedAmount || isNaN(parsedAmount)) {
      Alert.alert('Please enter a valid amount.');
      return;
    }

    const estimated = estimateGrams(parsedAmount, portion.label, selectedFood);

    if (estimated < 10) {
      Alert.alert(
        'Very Small Amount',
        'Are you sure that is the right quantity?',
        [
          { text: 'Edit', style: 'cancel' },
          { text: 'Accept', onPress: addIngredientConfirmed },
        ]
      );
    } else {
      addIngredientConfirmed();
    }
  };

  const handleEdit = (index) => {
    const item = ingredients[index];
    setAmount(item.amount.toString());
    setPortion(item.portion);
    setSelectedFood(item.food);
    setEditingIndex(index);
    setModalVisible(true);
  };

  const handleDelete = (index) => {
    Alert.alert('Delete item?', 'Are you sure?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        onPress: () => {
          const updated = [...ingredients];
          updated.splice(index, 1);
          setIngredients(updated);
        },
        style: 'destructive',
      },
    ]);
  };

  const handleContinue = async () => {
    const totals = ingredients.reduce(
      (sum, e) => {
        const calc = compute(e, e.food);
        sum.carbs += calc.carbs;
        sum.protein += calc.protein;
        sum.fiber += calc.fiber;
        sum.gl += calc.gl;
        return sum;
      },
      { carbs: 0, protein: 0, fiber: 0, gl: 0 }
    );

    const { data, error } = await supabase
      .from('meals')
      .insert([{ type: mealType, user_id }])
      .select()
      .single();

    if (error || !data) {
      Alert.alert('Failed to save meal.', error?.message || 'No data returned.');
      return;
    }

    navigation.navigate('Summary', {
      mealType,
      ingredients,
      totals,
      mealId: data.id,
    });
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={{ flex: 1 }}
    >
      <View style={{ flex: 1 }}>
        <ScrollView
          style={styles.container}
          contentContainerStyle={{ paddingBottom: 140 }}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.headerRow}>
            <Text style={styles.heading}>Log Your Meal</Text>
            <Pressable onPress={() => setInfoVisible(true)} style={styles.infoIcon}>
              <Ionicons name="information-circle-outline" size={22} color="#555" />
            </Pressable>
          </View>

          <TextInput
            placeholder="Search food..."
            value={query}
            onChangeText={setQuery}
            style={styles.searchBox}
          />

          {suggestions.length > 0 && (
            <View style={styles.dropdown}>
              {suggestions.map((item) => (
                <Pressable
                  key={item.id}
                  style={styles.suggestion}
                  onPress={() => {
                    setSelectedFood(item);
                    setModalVisible(true);
                    Keyboard.dismiss();
                  }}
                >
                  <Text>{item.name}</Text>
                </Pressable>
              ))}
            </View>
          )}

          <Text style={styles.subheading}>Ingredients</Text>
          {ingredients.length === 0 ? (
            <Text style={styles.empty}>No ingredients yet.</Text>
          ) : (
            ingredients.map((item, index) => (
              <View key={index} style={styles.ingredientRow}>
                <Text style={styles.ingredientText}>
                  {`${item.name} - ${item.original}`}
                </Text>
                <View style={styles.rowBtns}>
                  <Button title="Edit" onPress={() => handleEdit(index)} />
                  <Button title="Delete" color="#A33" onPress={() => handleDelete(index)} />
                </View>
              </View>
            ))
          )}

          <Modal visible={modalVisible} animationType="slide" transparent>
            <View style={styles.modalOverlay}>
              <View style={styles.modalCard}>
                <Text style={styles.modalTitle}>{selectedFood?.name}</Text>
                <TextInput
                  placeholder="Amount"
                  value={amount}
                  keyboardType="numeric"
                  onChangeText={setAmount}
                  style={styles.textInput}
                />
                <View style={styles.portionWrap}>
                  {getFilteredPortions().map((p) => (
                    <Pressable
                      key={p.label}
                      style={[
                        styles.portionBtn,
                        portion.label === p.label && styles.selectedPortion,
                      ]}
                      onPress={() => setPortion(p)}
                    >
                      <Text>{p.label}</Text>
                    </Pressable>
                  ))}
                </View>
                <Button
                  title={editingIndex !== null ? 'Update Ingredient' : 'Add Ingredient'}
                  onPress={handleAddIngredient}
                />
              </View>
            </View>
          </Modal>

          <Modal visible={infoVisible} transparent animationType="fade">
            <View style={styles.infoOverlay}>
              <View style={styles.infoModal}>
                <Text style={styles.infoText}>
                  Add each ingredient in your meal one at a time. Enter the amount before cooking or preparation. Some foods include a cooking method in the name (like ‘boiled’ or ‘roasted’) to reflect how you plan to prepare them, but the amount should still be uncooked.
                </Text>
                <Pressable style={styles.dismissBtn} onPress={() => setInfoVisible(false)}>
                  <Text style={styles.dismissText}>Got it</Text>
                </Pressable>
              </View>
            </View>
          </Modal>
        </ScrollView>

        <View style={styles.fixedFooter}>
          <Button
            title="Continue"
            disabled={ingredients.length === 0}
            onPress={handleContinue}
          />
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20, backgroundColor: '#F3F8F2' },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  heading: { fontSize: 22, fontWeight: '600', marginBottom: 10 },
  infoIcon: {
    marginTop: 4,
  },
  infoOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'center',
    padding: 24,
  },
  infoModal: {
    backgroundColor: '#fff',
    padding: 20,
    borderRadius: 12,
  },
  infoText: {
    fontSize: 16,
    marginBottom: 20,
    color: '#333',
  },
  dismissBtn: {
    backgroundColor: '#4CAF50',
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: 'center',
  },
  dismissText: {
    color: '#fff',
    fontWeight: '600',
  },
  searchBox: {
    backgroundColor: '#fff',
    padding: 10,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#ccc',
  },
  dropdown: {
    backgroundColor: '#fff',
    borderRadius: 6,
    marginTop: 4,
    borderWidth: 1,
    borderColor: '#ccc',
  },
  suggestion: {
    padding: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  subheading: { fontSize: 18, marginTop: 20, marginBottom: 8 },
  empty: { fontStyle: 'italic', color: '#777' },
  ingredientRow: {
    backgroundColor: '#E9F5EC',
    borderRadius: 8,
    padding: 10,
    marginVertical: 5,
  },
  ingredientText: {
    fontSize: 16,
    marginBottom: 4,
  },
  rowBtns: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginTop: 6,
    gap: 10,
  },
  modalOverlay: {
    flex: 1,
    justifyContent: 'center',
    padding: 20,
    backgroundColor: 'rgba(0,0,0,0.4)',
  },
  modalCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 20,
  },
  modalTitle: { fontSize: 20, fontWeight: '600', marginBottom: 10 },
  textInput: {
    borderWidth: 1,
    borderColor: '#ccc',
    padding: 10,
    borderRadius: 6,
    marginBottom: 10,
  },
  portionWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: 10,
  },
  portionBtn: {
    backgroundColor: '#E0F1E8',
    padding: 8,
    borderRadius: 6,
  },
  selectedPortion: {
    backgroundColor: '#B5DBC5',
  },
  fixedFooter: {
    position: 'absolute',
    bottom: 20,
    left: 20,
    right: 20,
    backgroundColor: '#F3F8F2',
    paddingVertical: 10,
    borderRadius: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
});
