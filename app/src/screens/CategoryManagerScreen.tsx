import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { useEffect, useState } from 'react';
import { FlatList, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { Button } from 'react-native-paper';
import { addCategory, COLORS, deleteCategory, loadCategories } from '../components/categories';
import { recalculateNoteCategories } from '../components/categoryAssigner';

const NOTES_KEY = '@notes_storage_v1';

const CategoryManagerScreen = ({ navigation }: any) => {
  const [categories, setCategories] = useState<any[]>([]);
  const [newCatName, setNewCatName] = useState('');
  const [selectedColor, setSelectedColor] = useState(COLORS[0]);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    loadCategories().then(setCategories);
  }, []);

  const handleAdd = async () => {
    const name = newCatName.trim();
    if (!name) return;

    // Prevent duplicate category names (case-insensitive)
    const exists = categories.some(c => (c.name || '').toLowerCase() === name.toLowerCase());
    if (exists) {
      // show inline error message under the input instead of an alert
      setErrorMessage('A category with that name already exists.');
      return;
    }
    const updated = await addCategory(newCatName, COLORS.indexOf(selectedColor));
  setCategories(updated);
  setNewCatName('');
  setErrorMessage(null);
    // Recalculate and persist notes with the updated categories
    try {
      const raw = await AsyncStorage.getItem(NOTES_KEY);
      const loadedNotes = raw ? JSON.parse(raw) : [];
      const updatedNotes = await recalculateNoteCategories(loadedNotes, updated);
      await AsyncStorage.setItem(NOTES_KEY, JSON.stringify(updatedNotes));
    } catch (e) {
      console.warn('Failed to update notes after adding category:', e);
    }
  };

  const handleDelete = async (id: string) => {
    const updated = await deleteCategory(id);
    setCategories(updated);
    // Recalculate and persist notes with the updated categories
    try {
      const raw = await AsyncStorage.getItem(NOTES_KEY);
      const loadedNotes = raw ? JSON.parse(raw) : [];
      const updatedNotes = await recalculateNoteCategories(loadedNotes, updated);
      await AsyncStorage.setItem(NOTES_KEY, JSON.stringify(updatedNotes));
    } catch (e) {
      console.warn('Failed to update notes after deleting category:', e);
    }
  };

  return (
    <View style={{ flex: 1, padding: 16 }}>
      <Text style={{ fontSize: 24, fontWeight: '700', marginBottom: 8 }}>Manage Categories</Text>

      <FlatList
        data={categories}
        keyExtractor={item => item.id}
        renderItem={({ item }) => (
          <View style={{ flexDirection: 'row', alignItems: 'center', marginVertical: 6 }}>
            <View style={{ width: 20, height: 20, borderRadius: 10, backgroundColor: item.color, marginRight: 8, borderColor: '#000', borderWidth: 1 }} />
            <Text style={{ flex: 1, fontSize: 18 }}>{item.name}</Text>
            <TouchableOpacity onPress={() => handleDelete(item.id)} style={{ backgroundColor: '#FADADD', paddingHorizontal: 8, paddingVertical: 6, borderRadius: 8, marginLeft: 8 }}>
              <Text style={{ color: '#6B0F1A', fontSize: 16, fontWeight: '600' }}>Delete</Text>
            </TouchableOpacity>
          </View>
        )}
      />

      <View style={{ marginTop: 16 }}>
  <Text style={{ fontWeight: '700', fontSize: 16 }}>Add new category:</Text>
        <TextInput
          placeholder="Category name"
          value={newCatName}
          onChangeText={(t) => { setNewCatName(t); setErrorMessage(null); }}
          style={{ borderWidth: 1, padding: 10, marginVertical: 8, borderRadius: 8, fontSize: 16 }}
        />
        {errorMessage ? (
          <Text style={{ color: '#b00020', marginBottom: 8 }}>{errorMessage}</Text>
        ) : null}
        <View style={{ flexDirection: 'row', marginBottom: 8 }}>
          {COLORS.map(color => (
            <TouchableOpacity
              key={color}
              onPress={() => setSelectedColor(color)}
              style={{
                backgroundColor: color,
                width: 30,
                height: 30,
                borderRadius: 15,
                marginHorizontal: 4,
                borderWidth: selectedColor === color ? 2 : 0,
              }}
            />
          ))}
        </View>
        <Button
          mode="contained-tonal"
          onPress={handleAdd}
          contentStyle={{ paddingVertical: 12 }}
          labelStyle={{ fontSize: 16, fontWeight: '600' }}
          style={{ borderRadius: 8 }}
        >
          Add Category
        </Button>
      </View>
    </View>
  );
};

export default CategoryManagerScreen;
