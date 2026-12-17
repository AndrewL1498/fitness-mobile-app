import { Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { useRef, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createProgram, createProgramCategory } from '@/services/api';

type NewProgramModalProps = {
  dark: boolean;
  categories: string[];
  onCategoryAdded: (name: string) => void;
  onClose: () => void;
  onCreated: (program: { category: string }) => void;
};

const workoutDays = {
  3: [1, 3, 5],
  4: [1, 2, 3, 4],
  5: [1, 2, 3, 4, 5],
};
type Frequency = keyof typeof workoutDays;
const frequencies: Frequency[] = [3, 4, 5];
const sessionTimes = ['15 minutes', '30 minutes', '45 minutes', '60 minutes'];
const weekOptions = Array.from({ length: 13 }, (_, index) => index + 4);
type MenuField = 'category' | 'frequency' | 'time' | 'weeks';
type OpenMenu = { field: MenuField; left: number; width: number; top?: number; bottom?: number; maxHeight: number };

const createWeeks = (count: number, frequency: Frequency) =>
  Array.from({ length: count }, (_, index) => ({
    week: index + 1,
    days: Array.from({ length: 7 }, (_, dayIndex) => {
      const day = dayIndex + 1;
      const workoutIndex = workoutDays[frequency].indexOf(day);
      return workoutIndex === -1
        ? { day, title: 'Rest Day', isRest: true }
        : { day, title: `Workout ${index * frequency + workoutIndex + 1}`, isRest: false };
    }),
  }));

export default function NewProgramModal({
  dark,
  categories,
  onCategoryAdded,
  onClose,
  onCreated,
}: NewProgramModalProps) {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('');
  const [menu, setMenu] = useState<OpenMenu | null>(null);
  const backdropRef = useRef<View>(null);
  const triggerRefs = useRef<Partial<Record<MenuField, View | null>>>({});
  const [categoryName, setCategoryName] = useState('');
  const [addingCategory, setAddingCategory] = useState(false);
  const [categoryError, setCategoryError] = useState('');
  const [description, setDescription] = useState('');
  const [frequency, setFrequency] = useState<Frequency>(3);
  const [time, setTime] = useState('');
  const [weeks, setWeeks] = useState(8);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const handleCreate = async () => {
    if (!title.trim()) {
      setError('Enter a program title.');
      return;
    }
    if (!categories.includes(category)) {
      setError('Choose a category.');
      return;
    }

    setSaving(true);
    setError('');
    const result = await createProgram({
      title: title.trim(),
      category,
      description: description.trim(),
      frequency: `${frequency}x per week`,
      time,
      weeks: createWeeks(weeks, frequency),
    });
    setSaving(false);

    if (result?._id) {
      onCreated(result);
      onClose();
    } else if (result === null) {
      setError("Can't reach the server. Make sure the API is running and your VPN is off.");
    } else {
      setError(result?.message ?? 'Could not create the program.');
    }
  };

  const addCategory = async () => {
    const name = categoryName.trim();
    if (!name || addingCategory) return;
    setAddingCategory(true);
    setCategoryError('');
    try {
      const token = await AsyncStorage.getItem('adminToken');
      if (!token) throw new Error('Sign out and sign back in as an admin to add categories.');
      const saved = await createProgramCategory(name, token);
      onCategoryAdded(saved.name);
      setCategory(saved.name);
      setCategoryName('');
      setMenu(null);
    } catch (error) {
      setCategoryError(error instanceof Error ? error.message : 'Could not save the category.');
    } finally {
      setAddingCategory(false);
    }
  };

  const inputStyle = [styles.input, dark && styles.darkInput];
  const handleClose = () => {
    if (saving || addingCategory) return;
    if (menu) setMenu(null);
    else onClose();
  };

  const openMenu = (field: MenuField) => {
    backdropRef.current?.measureInWindow((rootX, rootY, _width, rootHeight) => {
      triggerRefs.current[field]?.measureInWindow((x, y, width, height) => {
        const above = y - rootY - 12;
        const below = rootHeight - (y - rootY + height) - 12;
        const openAbove = below < 210 && above > below;
        const maxHeight = Math.min(320, openAbove ? above : below);
        if (maxHeight < 44) return;
        setMenu({
          field,
          left: x - rootX,
          width,
          ...(openAbove
            ? { bottom: rootHeight - (y - rootY) + 4 }
            : { top: y - rootY + height + 4 }),
          maxHeight,
        });
      });
    });
  };

  const renderTrigger = (field: MenuField, label: string, value: string) => (
    <View ref={(node) => { triggerRefs.current[field] = node; }} collapsable={false}>
      <TouchableOpacity
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${value}`}
        accessibilityState={{ expanded: menu?.field === field }}
        style={[...inputStyle, styles.categoryTrigger]}
        onPress={() => openMenu(field)}>
        <Text style={[styles.categoryText, dark && styles.darkText]}>{value}</Text>
        <Text style={[styles.categoryText, dark && styles.darkText]}>{menu?.field === field ? '▴' : '▾'}</Text>
      </TouchableOpacity>
    </View>
  );

  const menuOption = (label: string, selected: boolean, select: () => void) => (
    <TouchableOpacity
      key={label}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      style={styles.categoryOption}
      onPress={() => {
        select();
        setMenu(null);
      }}>
      <Text style={[styles.categoryText, dark && styles.darkText]}>{label}</Text>
      {selected && <Text style={[styles.categoryText, dark && styles.darkText]}>✓</Text>}
    </TouchableOpacity>
  );

  return (
    <Modal visible animationType="slide" transparent onRequestClose={handleClose}>
      <View ref={backdropRef} collapsable={false} style={styles.backdrop}>
        <View style={[styles.sheet, dark && styles.darkSheet]}>
          <ScrollView keyboardShouldPersistTaps="handled">
            <View style={styles.header}>
              <Text style={[styles.heading, dark && styles.darkText]}>New Program</Text>
              <TouchableOpacity disabled={saving || addingCategory} onPress={handleClose}>
                <Text style={[styles.close, dark && styles.darkText]}>Close</Text>
              </TouchableOpacity>
            </View>
            <TextInput style={inputStyle} placeholder="Program title" placeholderTextColor={dark ? '#888' : '#aaa'} value={title} onChangeText={setTitle} />
            {renderTrigger('category', 'Category', category || 'Choose category')}
            <TextInput style={[...inputStyle, styles.textArea]} placeholder="Description" placeholderTextColor={dark ? '#888' : '#aaa'} value={description} onChangeText={setDescription} multiline />
            {renderTrigger('frequency', 'Workout frequency', `${frequency}x per week`)}
            {renderTrigger('time', 'Workout time', time || 'Choose workout time')}
            {renderTrigger('weeks', 'Number of weeks', `${weeks} weeks`)}
            {error ? <Text style={styles.error}>{error}</Text> : null}
            <TouchableOpacity style={[styles.createButton, saving && styles.disabled]} onPress={handleCreate} disabled={saving}>
              <Text style={styles.createButtonText}>{saving ? 'Creating...' : 'Create Program'}</Text>
            </TouchableOpacity>
          </ScrollView>
        </View>
        {menu && (
          <View style={styles.menuLayer} accessibilityViewIsModal>
            <Pressable
              style={StyleSheet.absoluteFill}
              accessibilityRole="button"
              accessibilityLabel="Close dropdown"
              disabled={addingCategory}
              onPress={() => setMenu(null)}
            />
            <ScrollView
              keyboardShouldPersistTaps="handled"
              style={[
                styles.menu,
                dark && styles.darkInput,
                { left: menu.left, top: menu.top, bottom: menu.bottom, width: menu.width, maxHeight: menu.maxHeight },
              ]}
              contentContainerStyle={styles.menuContent}>
              {menu.field === 'category' && (
                <>
                  {categories.map((name) => menuOption(name, category === name, () => setCategory(name)))}
                  <TextInput
                    style={inputStyle}
                    accessibilityLabel="New category name"
                    placeholder="New category name"
                    placeholderTextColor="#888"
                    value={categoryName}
                    maxLength={60}
                    onChangeText={setCategoryName}
                  />
                  {categoryError ? <Text accessibilityRole="alert" style={styles.error}>{categoryError}</Text> : null}
                  <TouchableOpacity
                    accessibilityRole="button"
                    style={[styles.createButton, (!categoryName.trim() || addingCategory) && styles.disabled]}
                    disabled={!categoryName.trim() || addingCategory}
                    onPress={addCategory}>
                    <Text style={styles.createButtonText}>{addingCategory ? 'Saving…' : 'Add category'}</Text>
                  </TouchableOpacity>
                </>
              )}
              {menu.field === 'frequency' && frequencies.map((option) =>
                menuOption(`${option}x per week`, frequency === option, () => setFrequency(option))
              )}
              {menu.field === 'time' && sessionTimes.map((option) =>
                menuOption(option, time === option, () => setTime(option))
              )}
              {menu.field === 'weeks' && weekOptions.map((option) =>
                menuOption(`${option} weeks`, weeks === option, () => setWeeks(option))
              )}
            </ScrollView>
          </View>
        )}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0, 0, 0, 0.45)' },
  sheet: { maxHeight: '90%', backgroundColor: '#f9f9f9', borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 20 },
  darkSheet: { backgroundColor: '#121212' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 },
  heading: { color: '#111', fontSize: 24, fontWeight: 'bold' },
  darkText: { color: '#fff' },
  close: { color: '#007AFF', fontSize: 15, fontWeight: '600' },
  input: { backgroundColor: '#fff', borderColor: '#ddd', borderRadius: 10, borderWidth: 1, color: '#111', fontSize: 15, marginBottom: 12, padding: 12 },
  darkInput: { backgroundColor: '#1e1e1e', borderColor: '#444', color: '#fff' },
  categoryTrigger: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  categoryText: { color: '#111', fontSize: 15 },
  categoryOption: { minHeight: 44, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 8 },
  menuLayer: { ...StyleSheet.absoluteFillObject, zIndex: 1 },
  menu: {
    position: 'absolute',
    backgroundColor: '#fff',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#ddd',
    elevation: 8,
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
  },
  menuContent: { paddingHorizontal: 8, paddingTop: 4, paddingBottom: 4 },
  textArea: { height: 90, textAlignVertical: 'top' },
  error: { color: '#ff3b30', marginBottom: 12 },
  createButton: { alignItems: 'center', backgroundColor: '#007AFF', borderRadius: 12, marginBottom: 12, padding: 16 },
  disabled: { opacity: 0.6 },
  createButtonText: { color: '#fff', fontSize: 16, fontWeight: '600' },
});
