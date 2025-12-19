import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect } from '@react-navigation/native';
import { useRouter } from 'expo-router';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Animated,
  FlatList,
  Keyboard,
  PanResponder,
  Platform,
  StatusBar,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Button } from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { loadCategories } from '../components/categories';
import {
  assignCategory,
  recalculateNoteCategories,
} from '../components/categoryAssigner';
import { miniLMLastError, miniLMUsingStub } from '../components/miniLMHelpers';
import { Note } from '../types';
import CategoriesBar from './CategoriesBar';

const NOTES_KEY = '@notes_storage_v1';
const TRASH_KEY = '@notes_trash_v1';
const FONT_SIZE_KEY = '@notes_font_size_v1';

interface NoteItemProps {
  item: Note;
  category?: any;
  onDelete: (id: string) => void;
  activeSwipeId: string | null;
  setActiveSwipeId: (id: string | null) => void;
  fontSize: number;
  categoryFontSize: number;
}

const NoteItem: React.FC<NoteItemProps> = ({
  item,
  category,
  onDelete,
  activeSwipeId,
  setActiveSwipeId,
  fontSize,
  categoryFontSize,
}) => {
  const translateX = useRef(new Animated.Value(0)).current;
  const opacity = useRef(new Animated.Value(1)).current;

  // keep latest activeSwipeId in a ref so PanResponder always reads current value
  const activeSwipeIdRef = useRef<string | null>(activeSwipeId);
  useEffect(() => {
    activeSwipeIdRef.current = activeSwipeId;
  }, [activeSwipeId]);

  const panResponder = useRef(
    PanResponder.create({
      // let FlatList handle touches until we detect a clear horizontal swipe
      onStartShouldSetPanResponder: () => false,
      onMoveShouldSetPanResponder: (_, gesture) => {
        if (activeSwipeIdRef.current !== null) return false;
        const horizontal = Math.abs(gesture.dx);
        const vertical = Math.abs(gesture.dy);
        return horizontal > 6 && horizontal > vertical;
      },
      onPanResponderGrant: () => {
        // claim swipe for this item
        setActiveSwipeId(item.id);
      },
      onPanResponderMove: (_, gesture) => {
        // only move if this item is the active one
        if (activeSwipeIdRef.current === item.id) {
          const clampedDx = Math.max(-150, Math.min(150, gesture.dx));
          translateX.setValue(clampedDx);
        }
      },
      onPanResponderRelease: (_, gesture) => {
        if (activeSwipeIdRef.current !== item.id) return;
        const threshold = 100;
        if (Math.abs(gesture.dx) > threshold) {
          Animated.parallel([
            Animated.timing(translateX, {
              toValue: gesture.dx > 0 ? 300 : -300,
              duration: 200,
              useNativeDriver: true,
            }),
            Animated.timing(opacity, {
              toValue: 0,
              duration: 200,
              useNativeDriver: true,
            }),
          ]).start(() => {
            onDelete(item.id);
            setActiveSwipeId(null);
            translateX.setValue(0); // reset for safety
            opacity.setValue(1);
          });
        } else {
          Animated.spring(translateX, {
            toValue: 0,
            useNativeDriver: true,
          }).start(() => setActiveSwipeId(null));
        }
      },
      onPanResponderTerminate: () => {
        Animated.spring(translateX, {
          toValue: 0,
          useNativeDriver: true,
        }).start(() => setActiveSwipeId(null));
      },
    })
  ).current;

  return (
    <Animated.View
      {...panResponder.panHandlers}
      style={{
        transform: [{ translateX }],
        opacity,
      }}
    >
      <View
        style={{
          backgroundColor: category?.color ?? '#f2f2f2',
          marginVertical: 4,
          padding: 12,
          borderRadius: 10,
          flex: 1,
          borderWidth: 1,
          borderColor: 'rgba(0,0,0,0.08)',
        }}
      >
        <Text allowFontScaling={false} style={{ color: '#0f172a', fontSize }}>
          {item.text}
        </Text>
        <Text allowFontScaling={false} style={{ fontSize: categoryFontSize, color: '#475569' }}>
          {category?.name ?? 'Uncategorized'}
        </Text>
      </View>
    </Animated.View>
  );
};

const NotesScreen = () => {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [notes, setNotes] = useState<Note[]>([]);
  const [noteText, setNoteText] = useState('');
  const [categories, setCategories] = useState<any[]>([]);
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(
    null
  );
  const [activeSwipeId, setActiveSwipeId] = useState<string | null>(null);
  const [deletedNotes, setDeletedNotes] = useState<Note[]>([]);
  const [showRecycleBin, setShowRecycleBin] = useState<boolean>(false);
  const [usingStub, setUsingStub] = useState<boolean>(miniLMUsingStub());
  const [miniLMError, setMiniLMError] = useState<string | null>(miniLMLastError());
  const [fontSize, setFontSize] = useState<number>(16);
  const [isKeyboardVisible, setKeyboardVisible] = useState(false);
  const [keyboardInset, setKeyboardInset] = useState(insets.bottom);
  const [uiVersion, setUiVersion] = useState(0);

  const topPadding = Math.max(insets.top, StatusBar.currentHeight ?? 0) + 4;
  const clampFontSize = (size: number) => Math.min(28, Math.max(12, size));
  const categoryFontSize = Math.max(10, fontSize - 4);

  useEffect(() => {
    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';

    const showSub = Keyboard.addListener(showEvent, (e) => {
      setKeyboardVisible(true);
      const kbHeight = e?.endCoordinates?.height ?? 0;
      const safeBottom = insets.bottom;
      const effectiveKeyboard = Math.max(kbHeight - safeBottom, 0);
      const buffer = 20; // keep the bar slightly above the keyboard
      setKeyboardInset(safeBottom + effectiveKeyboard + buffer);
    });
    const hideSub = Keyboard.addListener(hideEvent, () => {
      setKeyboardVisible(false);
      setKeyboardInset(insets.bottom);
    });

    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, [insets.bottom]);

  useFocusEffect(
    useCallback(() => {
      let mounted = true;
      (async () => {
        try {
          const cats = await loadCategories();
          const raw = await AsyncStorage.getItem(NOTES_KEY);
          const loadedNotes: Note[] = raw ? JSON.parse(raw) : [];
          const trashRaw = await AsyncStorage.getItem(TRASH_KEY);
          const storedTrash: Note[] = trashRaw ? JSON.parse(trashRaw) : [];
          const storedFontSize = await AsyncStorage.getItem(FONT_SIZE_KEY);

          const updatedNotes = await recalculateNoteCategories(loadedNotes, cats);

          if (mounted) {
            setCategories(cats);
            setNotes(updatedNotes);
            setDeletedNotes(storedTrash);
            setUiVersion((v) => v + 1); // force rerender to avoid any stale layout state
            if (storedFontSize) {
              const parsed = parseInt(storedFontSize, 10);
              if (!Number.isNaN(parsed)) {
                setFontSize(clampFontSize(parsed));
              }
            }
            if (
              selectedCategoryId &&
              !cats.find((c: any) => c.id === selectedCategoryId)
            ) {
              setSelectedCategoryId(null);
            }
          }

          await AsyncStorage.setItem(NOTES_KEY, JSON.stringify(updatedNotes));
          await AsyncStorage.setItem(TRASH_KEY, JSON.stringify(storedTrash));
          setUsingStub(miniLMUsingStub());
          setMiniLMError(miniLMLastError());
        } catch (e) {
          console.warn('Failed to load categories/notes:', e);
        }
      })();

      return () => {
        mounted = false;
      };
    }, [selectedCategoryId])
  );

  const addNote = async () => {
    if (!noteText.trim()) return;
    const newNote: Note = {
      id: Date.now().toString(),
      text: noteText,
    };
    const assigned = await assignCategory(newNote, categories);
    newNote.categoryId = assigned;

    setNotes((prev) => {
      const updated = [newNote, ...prev];
      AsyncStorage.setItem(NOTES_KEY, JSON.stringify(updated));
      return updated;
    });
    setNoteText('');
    setUsingStub(miniLMUsingStub());
    setMiniLMError(miniLMLastError());
  };

  const deleteNote = (id: string) => {
    setNotes((prev) => {
      const noteToDelete = prev.find((n) => n.id === id);
      const filtered = prev.filter((n) => n.id !== id);
      AsyncStorage.setItem(NOTES_KEY, JSON.stringify(filtered));
      if (noteToDelete) {
        const trashed: Note = { ...noteToDelete, deletedAt: Date.now() };
        setDeletedNotes((existing) => {
          const updatedTrash = [trashed, ...existing];
          AsyncStorage.setItem(TRASH_KEY, JSON.stringify(updatedTrash));
          return updatedTrash;
        });
      }
      return filtered;
    });
  };

  const restoreNote = async (id: string) => {
    const noteToRestore = deletedNotes.find((n) => n.id === id);
    if (!noteToRestore) return;

    let restoredCategory: string | null | undefined = noteToRestore.categoryId;
    const categoryStillExists = categories.some((c) => c.id === restoredCategory);
    if (!restoredCategory || !categoryStillExists) {
      restoredCategory = await assignCategory(noteToRestore, categories);
    }

    const restoredNote: Note = {
      ...noteToRestore,
      deletedAt: undefined,
      categoryId: restoredCategory,
    };

    setNotes((prev) => {
      const updated = [restoredNote, ...prev];
      AsyncStorage.setItem(NOTES_KEY, JSON.stringify(updated));
      return updated;
    });

    setDeletedNotes((prev) => {
      const remaining = prev.filter((n) => n.id !== id);
      AsyncStorage.setItem(TRASH_KEY, JSON.stringify(remaining));
      return remaining;
    });

    setUsingStub(miniLMUsingStub());
    setMiniLMError(miniLMLastError());
  };

  const emptyRecycleBin = () => {
    setDeletedNotes(() => {
      AsyncStorage.setItem(TRASH_KEY, JSON.stringify([]));
      return [];
    });
  };

  const handleSelectCategory = (id: string | null) => {
    setSelectedCategoryId((prev) => (prev === id ? null : id));
  };

  return (
    <>
      <StatusBar barStyle="dark-content" backgroundColor="#f8fafc" />
      <View
        style={{
          flex: 1,
          paddingHorizontal: 16,
          paddingTop: topPadding,
          paddingBottom: keyboardInset,
          backgroundColor: '#f8fafc',
        }}
      >
        <CategoriesBar
          key={uiVersion}
          categories={categories}
          notes={notes}
          onOpenManager={() =>
            router.push('/src/screens/CategoryManagerScreen')
          }
          onSelectCategory={handleSelectCategory}
          selectedCategoryId={selectedCategoryId}
          recycleBinCount={deletedNotes.length}
          recycleBinActive={showRecycleBin}
          onToggleRecycleBin={() => setShowRecycleBin((v) => !v)}
          fontSize={fontSize}
        />
        <Text style={{ fontSize: 12, color: '#666', marginTop: 4 }}>
          AI model: {usingStub ? 'stub fallback' : 'MiniLM (onnxruntime)'}
          {usingStub && miniLMError ? ` (${miniLMError})` : ''}
        </Text>

        {showRecycleBin && (
          <View
            style={{
              backgroundColor: '#eef2f7',
              borderRadius: 12,
              padding: 12,
              borderWidth: 1,
              borderColor: '#d0d7e2',
              marginBottom: 6,
            }}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
              <Text allowFontScaling={false} style={{ fontWeight: '700', color: '#0f172a', fontSize: categoryFontSize + 2 }}>
                Recycle bin
              </Text>
              {deletedNotes.length > 0 && (
                <Button
                  mode="text"
                  compact
                  onPress={emptyRecycleBin}
                  style={{ borderRadius: 8 }}
                  contentStyle={{ paddingHorizontal: 8 }}
                  labelStyle={{ fontSize: categoryFontSize }}
                >
                  Empty
                </Button>
              )}
            </View>
            {deletedNotes.length === 0 ? (
              <Text allowFontScaling={false} style={{ color: '#475569', fontSize: categoryFontSize }}>
                Recycle bin is empty.
              </Text>
            ) : (
              deletedNotes.map((n, idx) => {
                const cat = categories.find((c) => c.id === n.categoryId);
                const isLast = idx === deletedNotes.length - 1;
                return (
                  <View
                    key={n.id}
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      paddingVertical: 6,
                      borderBottomWidth: isLast ? 0 : 1,
                      borderColor: '#d8dee9',
                    }}
                  >
                    <View style={{ flex: 1, marginRight: 8 }}>
                      <Text
                        allowFontScaling={false}
                        numberOfLines={2}
                        style={{
                          fontWeight: '600',
                          color: '#0f172a',
                          marginBottom: 2,
                          fontSize,
                        }}
                      >
                        {n.text}
                      </Text>
                      <Text allowFontScaling={false} style={{ color: '#475569', fontSize: categoryFontSize }}>
                        {cat ? `Category: ${cat.name}` : 'Uncategorized'}
                      </Text>
                    </View>
                    <Button
                      mode="contained-tonal"
                      compact
                      onPress={() => restoreNote(n.id)}
                      style={{ borderRadius: 10 }}
                      contentStyle={{ paddingHorizontal: 10 }}
                      labelStyle={{ fontSize: categoryFontSize }}
                    >
                      Restore
                    </Button>
                  </View>
                );
              })
            )}
          </View>
        )}

        <View style={{ flex: 1 }}>
          <FlatList
            data={
              selectedCategoryId
                ? notes.filter((n) => n.categoryId === selectedCategoryId)
                : notes
            }
            keyExtractor={(n) => n.id}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
            contentContainerStyle={{ paddingBottom: 24 }}
            renderItem={({ item }) => (
              <NoteItem
                item={item}
                category={categories.find((c) => c.id === item.categoryId)}
                onDelete={deleteNote}
                activeSwipeId={activeSwipeId}
                setActiveSwipeId={setActiveSwipeId}
                fontSize={fontSize}
                categoryFontSize={categoryFontSize}
              />
            )}
          />
        </View>

        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            paddingHorizontal: 0,
            paddingVertical: 8,
            paddingBottom: isKeyboardVisible ? 8 : Math.max(8, insets.bottom),
            backgroundColor: '#fff',
            borderTopWidth: 1,
            borderColor: '#ddd',
          }}
        >
          <TextInput
            placeholder="Write a note..."
            value={noteText}
            onChangeText={setNoteText}
            allowFontScaling={false}
            style={{
              flex: 1,
              minHeight: 44,
              borderWidth: 1,
              borderRadius: 8,
              paddingHorizontal: 10,
              paddingVertical: Math.max(8, fontSize / 2),
              marginRight: 8,
              borderColor: '#ccc',
              color: '#0f172a',
              fontSize,
            }}
            placeholderTextColor="#94a3b8"
          />
          <Button
            mode="contained-tonal"
            onPress={addNote}
            contentStyle={{ paddingVertical: 6, paddingHorizontal: 12 }}
            style={{ borderRadius: 8 }}
            labelStyle={{ fontSize: Math.max(14, fontSize - 2) }}
          >
            Add
          </Button>
        </View>
      </View>
    </>
  );
};

export default NotesScreen;
