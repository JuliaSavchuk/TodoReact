import React, { useState, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  StyleSheet,
  Alert,
  LayoutAnimation,
  Platform,
  UIManager,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import useTheme from '@/hooks/useTheme';

type Note = {
  userId: number;
  id: number;
  title: string;
  completed: boolean;
  important: boolean;
};

export default function NotesScreen() {
  const [notes, setNotes] = useState<Note[]>([]);
  const [text, setText] = useState('');
  const [editingId, setEditingId] = useState<number | null>(null);
  const [sortBy, setSortBy] = useState<'date' | 'alpha' | 'importance'>('date');
  const { colors } = useTheme();

  // Увімкнення анімацій на Android
  useEffect(() => {
    if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
      UIManager.setLayoutAnimationEnabledExperimental(true);
    }
  }, []);

  // Завантаження нотаток з AsyncStorage
  useEffect(() => {
    const loadNotes = async () => {
      try {
        const storedNotes = await AsyncStorage.getItem('notes');
        if (storedNotes) {
          let parsed: Note[] = JSON.parse(storedNotes);
          parsed = parsed.map((note) => ({ ...note, important: note.important ?? false }));
          setNotes(parsed);
        }
      } catch (error) {
        console.error('Failed to load notes from storage', error);
      }
    };
    loadNotes();
  }, []);

  const saveNotes = async (updatedNotes: Note[]) => {
    try {
      await AsyncStorage.setItem('notes', JSON.stringify(updatedNotes));
    } catch (error) {
      console.error('Failed to save notes to storage', error);
    }
  };

  const addOrUpdateNote = async () => {
    if (!text.trim()) return;

    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);

    let updatedNotes: Note[];
    if (editingId !== null) {
      updatedNotes = notes.map((note) =>
        note.id === editingId ? { ...note, title: text.trim() } : note
      );
      setEditingId(null);
    } else {
      const newNote: Note = {
        userId: 1,
        id: Date.now(),
        title: text.trim(),
        completed: false,
        important: false,
      };
      updatedNotes = [...notes, newNote];
    }

    setNotes(updatedNotes);
    setText('');
    await saveNotes(updatedNotes);
  };

  const deleteNote = (id: number) => {
    Alert.alert(
      'Видалення нотатки',
      'Ви впевнені, що хочете видалити цю нотатку?',
      [
        { text: 'Скасувати', style: 'cancel' },
        {
          text: 'Видалити',
          style: 'destructive',
          onPress: async () => {
            LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
            const updatedNotes = notes.filter((note) => note.id !== id);
            setNotes(updatedNotes);
            await saveNotes(updatedNotes);
          },
        },
      ]
    );
  };

  const toggleImportant = async (id: number) => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    const updatedNotes = notes.map((note) =>
      note.id === id ? { ...note, important: !note.important } : note
    );
    setNotes(updatedNotes);
    await saveNotes(updatedNotes);
  };

  const startEdit = (note: Note) => {
    setText(note.title);
    setEditingId(note.id);
  };

  const sortedNotes = useMemo(() => {
    let sorted = [...notes];
    if (sortBy === 'date') {
      sorted.sort((a, b) => b.id - a.id);
    } else if (sortBy === 'alpha') {
      sorted.sort((a, b) => a.title.localeCompare(b.title));
    } else if (sortBy === 'importance') {
      sorted.sort((a, b) => {
        if (a.important === b.important) return b.id - a.id;
        return a.important ? -1 : 1;
      });
    }
    return sorted;
  }, [notes, sortBy]);

  const renderNote = ({ item }: { item: Note }) => (
    <TouchableOpacity
      onPress={() => startEdit(item)}
      style={[styles.noteItem, { backgroundColor: colors.surface, borderColor: colors.primary }]}
    >
      <View style={styles.noteContent}>
        <TouchableOpacity onPress={(e) => { e.stopPropagation(); toggleImportant(item.id); }}>
          <Ionicons
            name={item.important ? 'star' : 'star-outline'}
            size={24}
            color={item.important ? colors.primary : colors.text}
          />
        </TouchableOpacity>
        <Text
          style={[
            styles.noteText,
            { color: colors.text, textDecorationLine: item.completed ? 'line-through' : 'none' },
          ]}
        >
          {item.title}
        </Text>
      </View>
      <TouchableOpacity onPress={() => deleteNote(item.id)}>
        <Ionicons name="trash" size={24} color={colors.primary} />
      </TouchableOpacity>
    </TouchableOpacity>
  );

  return (
    <View style={[styles.container, { backgroundColor: colors.surface }]}>
      <Text style={[styles.title, { color: colors.text }]}>Мої нотатки</Text>

      <View style={styles.inputContainer}>
        <TextInput
          style={[styles.input, { backgroundColor: colors.surface, color: colors.text, borderColor: colors.primary }]}
          value={text}
          onChangeText={setText}
          placeholder="Введіть текст нотатки..."
          placeholderTextColor="#888"
        />
        <TouchableOpacity style={[styles.addButton, { backgroundColor: colors.primary }]} onPress={addOrUpdateNote}>
          <Text style={styles.addButtonText}>{editingId ? 'Зберегти' : 'Додати'}</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.sortContainer}>
        {(['date', 'alpha', 'importance'] as const).map((type) => (
          <TouchableOpacity
            key={type}
            style={[styles.sortButton, sortBy === type && { backgroundColor: colors.primary }]}
            onPress={() => setSortBy(type)}
          >
            <Text style={[styles.sortText, { color: sortBy === type ? '#fff' : colors.text }]}>
              {type === 'date' ? 'За датою' : type === 'alpha' ? 'За алфавітом' : 'За важливістю'}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <FlatList
        data={sortedNotes}
        keyExtractor={(item) => item.id.toString()}
        renderItem={renderNote}
        style={styles.list}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20 },
  title: { fontSize: 28, fontWeight: 'bold', marginBottom: 20 },
  inputContainer: { flexDirection: 'row', marginBottom: 20 },
  input: { flex: 1, borderWidth: 1, borderRadius: 10, padding: 15, marginRight: 10, fontSize: 18 },
  addButton: { paddingHorizontal: 25, justifyContent: 'center', borderRadius: 10 },
  addButtonText: { color: '#fff', fontWeight: 'bold', fontSize: 18 },
  sortContainer: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 15 },
  sortButton: { padding: 10, borderRadius: 8, borderWidth: 1, borderColor: '#ccc' },
  sortText: { fontSize: 14 },
  list: { flex: 1 },
  noteItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 15,
    marginBottom: 10,
    borderRadius: 12,
    borderWidth: 2,
  },
  noteContent: { flexDirection: 'row', alignItems: 'center', flex: 1 },
  noteText: { fontSize: 18, marginLeft: 10, flex: 1 },
});