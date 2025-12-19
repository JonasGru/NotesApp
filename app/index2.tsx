import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { useEffect, useState } from 'react';
import { recalculateNoteCategories } from './src/components/categoryAssigner';

import { assignCategory } from './src/components/categoryAssigner';
import { Category, Note } from './src/types';

import {
  Button,
  FlatList,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from 'react-native';
import {
  GestureHandlerRootView,
  Swipeable
} from 'react-native-gesture-handler';


const STORAGE_KEY = '@notes_with_categories_demo';

// 6 soft pastel colors
const CATEGORY_COLORS = [
  '#FFB3BA',
  '#FFDFBA',
  '#FFFFBA',
  '#BAFFC9',
  '#BAE1FF',
  '#E2BAFF',
];

const App: React.FC = () => {
  const [notes, setNotes] = useState<Note[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [noteText, setNoteText] = useState<string>('');
  const [categoryName, setCategoryName] = useState<string>('');

  // --- Load and Save ---
  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    
    try {
      const data = await AsyncStorage.getItem(STORAGE_KEY);
      if (data) {
        const parsed = JSON.parse(data);
        setNotes(parsed.notes || []);
        setCategories(parsed.categories || []);
      }
    } catch (e) {
      console.error('Failed to load:', e);
    }
  };

  const saveData = async (newNotes: Note[], newCategories: Category[]) => {
    try {
      await AsyncStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({notes: newNotes, categories: newCategories}),
      );
    } catch (e) {
      console.error('Failed to save:', e);
    }
  };

  // --- Add & Delete Categories ---
  const addCategory = async () => {
    if (categoryName.trim() === '') return;
    const color = CATEGORY_COLORS[categories.length % CATEGORY_COLORS.length];
    const newCat: Category = {
      id: Date.now().toString(),
      name: categoryName.trim(),
      color,
      // embedding: [0],
    };

    
    const newCategories = [...categories, newCat];


    setCategories(newCategories);
    const updatedNotes = await recalculateNoteCategories(notes, newCategories);
    setNotes(updatedNotes);
    setCategoryName('');
  };


  const addNote = async () => {
    if (noteText.trim() === '') return;

    const newNote: Note = {
      id: Date.now().toString(),
      text: noteText,
    };

    // Automatically assign category
    const assignedCategoryId = await assignCategory(newNote, categories);
    newNote.categoryId = assignedCategoryId;

    const newNotes = [...notes, newNote];
    setNotes(newNotes);
    setNotes(newNotes);
    setNoteText('');
  };


  const deleteNote = (id: string) => {
    const newNotes = notes.filter(n => n.id !== id);
    setNotes(newNotes);
    saveData(newNotes, categories);
  };

  // --- Render ---
  const renderNoteRightActions = (id: string) => (
    <TouchableOpacity
      style={styles.deleteButton}
      onPress={() => deleteNote(id)}>
      <Text style={styles.deleteText}>Delete</Text>
    </TouchableOpacity>
  );

  // const renderCategoryUpAction = (id: string) => (
  //   <TouchableOpacity
  //      style={styles.deleteUpButton}
  //     onPress={() => deleteCategory(id)}>
  //     <Text style={styles.deleteText}>Remove</Text>
  //   </TouchableOpacity>
  // );

const deleteCategory = async (id: string) => {
  const newCategories = categories.filter(cat => cat.id !== id);
  
  setCategories(newCategories);
  // saveCategories(newCategories);
  const updatedNotes = await recalculateNoteCategories(notes, newCategories);
  
  // saveData(filteredNotes, newCategories);
  setNotes(updatedNotes);
  // setCategories(newCategories);
};

  const getCategoryColor = (id: string) => {
    const cat = categories.find(c => c.id === id);
    return cat ? cat.color : '#f9f9f9';
  };

  return (
    <GestureHandlerRootView style={{flex: 1}}>
      <View style={styles.container}>
        <Text style={styles.title}>🎨 Notes Demo with Auto Categories</Text>

        {/* Add category */}
        <View style={styles.inputRow}>
          <TextInput
            style={styles.input}
            placeholder="New category..."
            value={categoryName}
            onChangeText={setCategoryName}
          />
          <Button title="Add" onPress={addCategory} />
        </View>

        {/* Category list */}
        <FlatList
          style={{flex: 1}}
          data={categories}
          keyExtractor={item => item.id}
          horizontal
          showsHorizontalScrollIndicator={false}
          renderItem={({item}) => (
            // renderCategoryUpAction
            // <Swipeable renderRightActions={() => (item.id)}>
            //   <View
            //     style={[
            //       styles.categoryBubble,
            //       {backgroundColor: item.color},
            //     ]}>
            //     <Text style={styles.categoryText}>{item.name}</Text>
            //   </View>
            // </Swipeable>
            
          <View style={[styles.categoryItem, {backgroundColor: item.color}]}>
            <Text style={styles.categoryText}>{item.name}</Text>
            <TouchableOpacity
              onPress={() => deleteCategory(item.id)}
              style={styles.deleteCategoryButton}>
              <Text style={styles.deleteCategoryText}>✕</Text>
            </TouchableOpacity>
          </View>
            
          )}
          contentContainerStyle={{marginBottom: 10}}
        />

        {/* Add note */}
        <View style={styles.inputRow}>
          <TextInput
            style={styles.input}
            placeholder="Write a note..."
            value={noteText}
            onChangeText={setNoteText}
          />
          <Button title="Add" onPress={addNote} />
        </View>

        {/* Notes list */}
        <FlatList
          style={{flex: 11}}
          data={notes}
          keyExtractor={item => item.id}
          renderItem={({item}) => (
            <Swipeable renderRightActions={() => renderNoteRightActions(item.id)}>
              <View
                style={[
                  styles.noteItem,
                  {backgroundColor: getCategoryColor(item.categoryId? item.categoryId : "null")},
                ]}>
                <Text style={styles.noteText}>{item.text}</Text>
                <Text style={styles.noteCat}>
                  Category:{' '}
                  {categories.find(c => c.id === item.categoryId)?.name ||
                    'Unknown'}
                </Text>
              </View>
            </Swipeable>
          )}
        />
      </View>
    </GestureHandlerRootView>
  );
};

const styles = StyleSheet.create({
  container: {flex: 1, padding: 20, backgroundColor: '#fff'},
  title: {fontSize: 22, fontWeight: 'bold', marginBottom: 10},
  inputRow: {flexDirection: 'row', marginBottom: 10},
  input: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#ccc',
    padding: 10,
    marginRight: 10,
    borderRadius: 5,
  },
  categoryBubble: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 200,
    marginRight: 8,
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowOffset: {width: 0, height: 1},
    shadowRadius: 2,
  },
  categoryText: {fontWeight: 'bold'},
  noteItem: {
    padding: 15,
    borderRadius: 8,
    borderBottomWidth: 1,
    borderColor: '#ddd',
    marginBottom: 8,
  },
  noteText: {fontSize: 16},
  noteCat: {fontSize: 12, color: '#555', marginTop: 4},
  deleteButton: {
    backgroundColor: '#e6817aff',
    justifyContent: 'center',
    alignItems: 'flex-end',
    width: 80,
    height: '90%',
    borderRadius: 10,
    // marginLeft: 5,
  // marginRight: -8,

  },

  deleteText: {color: 'white', fontWeight: 'bold', padding: 20},
  categoryItem: {
  flexDirection: 'row',
  alignItems: 'center',
  paddingHorizontal: 12,
  paddingVertical: 8,
  borderRadius: 16,
  marginRight: 8,
},
deleteCategoryButton: {
  marginLeft: 6,
  backgroundColor: 'rgba(0,0,0,0.1)',
  borderRadius: 10,
  paddingHorizontal: 4,
  paddingVertical: 2,
},
deleteCategoryText: {
  color: '#333',
  fontWeight: 'bold',
  fontSize: 12,
},

});

export default App;
