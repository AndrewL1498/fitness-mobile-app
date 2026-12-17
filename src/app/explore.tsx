import { useCallback, useState } from 'react';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  TextInput,
  Modal,
  Image,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useTheme } from '@/context/ThemeContext';
import { DEFAULT_PROGRAM_CATEGORIES, deleteProgram, fetchAllPrograms, fetchProgramCategories, fetchProgramsByCategory } from '@/services/api';
import NewProgramModal from '@/components/NewProgramModal';

type ProgramCardInfo = { _id: string; title: string };
type SearchProgram = ProgramCardInfo & { category?: string };

function WorkoutCard({ label, id, dark, image, onDelete }: {
  label: string;
  id: string;
  dark: boolean;
  image?: string | null;
  onDelete?: () => void;
}) {
  const router = useRouter();

  return (
    <View style={[styles.card, dark && styles.darkCard]}>
      <TouchableOpacity onPress={() => router.push(`/program/${encodeURIComponent(id)}` as any)}>
        <View style={[styles.cardImagePlaceholder, dark && styles.darkCardImagePlaceholder]}>
          {!!image && <Image source={{ uri: image }} style={styles.cardCover} resizeMode="cover" />}
        </View>
        <Text style={[styles.cardTitle, dark && styles.darkText]}>{label}</Text>
      </TouchableOpacity>
      {onDelete && (
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel={`Delete ${label}`}
          style={styles.deleteIcon}
          onPress={onDelete}>
          <Text style={[styles.deleteIconText, styles.deleteGlyph]}>×</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

function SearchResultCard({ label, category, dark, onPress }: {
  label: string;
  category?: string;
  dark: boolean;
  onPress: () => void;
}) {
  return (
    <TouchableOpacity
      style={[styles.searchResultCard, dark && styles.darkCard]}
      onPress={onPress}>
      <View style={[styles.searchResultImage, dark && styles.darkCardImagePlaceholder]} />
      <View style={styles.searchResultInfo}>
        <Text style={[styles.searchResultTitle, dark && styles.darkText]}>{label}</Text>
        {!!category && <Text style={[styles.searchResultSubtitle, dark && styles.darkSubText]}>{category}</Text>}
      </View>
    </TouchableOpacity>
  );
}

export default function ExploreScreen() {
  const router = useRouter();
  const { category } = useLocalSearchParams<{ category?: string }>();
  const [activeFilter, setActiveFilter] = useState('Skills');
  const [categories, setCategories] = useState(DEFAULT_PROGRAM_CATEGORIES);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchCatalog, setSearchCatalog] = useState<SearchProgram[] | null>(null);
  const [searchError, setSearchError] = useState(false);
  const [programs, setPrograms] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showNew, setShowNew] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<ProgramCardInfo | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');
  const [refreshKey, setRefreshKey] = useState(0);
  const { darkMode: dark, isAdmin } = useTheme();

  const closeSearch = () => {
    setSearchOpen(false);
    setSearchQuery('');
  };

  const confirmDelete = async () => {
    if (!isAdmin || !pendingDelete || deleting) return;
    setDeleting(true);
    setDeleteError('');
    try {
      const token = await AsyncStorage.getItem('adminToken');
      if (!token) throw new Error('Sign out and sign back in as an admin to delete programs.');
      await deleteProgram(pendingDelete._id, token);
      setPrograms((current) => current.filter((program) => program._id !== pendingDelete._id));
      setRefreshKey((key) => key + 1);
      setPendingDelete(null);
    } catch (error) {
      setDeleteError(error instanceof Error ? error.message : 'Could not delete the program.');
    } finally {
      setDeleting(false);
    }
  };

  useFocusEffect(useCallback(() => {
    let active = true;
    fetchProgramCategories().then((names) => {
      if (active) setCategories(names);
    }).catch(() => {});
    return () => { active = false; };
  }, []));

  useFocusEffect(useCallback(() => {
    if (category && categories.includes(category)) {
      setActiveFilter(category);
      setSearchOpen(false);
      setSearchQuery('');
    }
  }, [category, categories]));

  useFocusEffect(useCallback(() => {
    let active = true;
    const loadPrograms = async () => {
      setLoading(true);
      const data = await fetchProgramsByCategory(activeFilter);
      if (!active) return;
      setPrograms(data);
      setLoading(false);
    };
    loadPrograms();
    return () => { active = false; };
  }, [activeFilter, refreshKey]));

  useFocusEffect(useCallback(() => {
    if (!searchOpen) return;
    let active = true;
    setSearchCatalog(null);
    setSearchError(false);
    fetchAllPrograms({ throwOnError: true }).then((items) => {
      if (active) setSearchCatalog(items);
    }).catch(() => {
      if (active) setSearchError(true);
    });
    return () => { active = false; };
  }, [searchOpen, refreshKey]));

  const query = searchQuery.trim().toLowerCase();
  const searchResults = searchCatalog?.filter(
    (program) => program.title.toLowerCase().includes(query)
  ) ?? [];

  return (
    <ScrollView
      style={[styles.container, dark && styles.darkContainer]}
      showsVerticalScrollIndicator={false}>

      {/* Header */}
      <View style={styles.header}>
        {searchOpen ? (
          <>
            <TextInput
              style={[styles.searchInput, dark && styles.darkSearchInput]}
              placeholder="Search programs…"
              placeholderTextColor={dark ? '#888' : '#aaa'}
              value={searchQuery}
              onChangeText={setSearchQuery}
              autoFocus
            />
            <TouchableOpacity onPress={closeSearch}>
              <Text style={[styles.searchIcon, dark && styles.darkText]}>✕</Text>
            </TouchableOpacity>
          </>
        ) : (
          <>
            <View style={styles.searchButton} />
            <Text style={[styles.heading, dark && styles.darkText]}>EXPLORE</Text>
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel="Search programs"
              style={styles.searchButton}
              onPress={() => setSearchOpen(true)}>
              <View style={styles.searchGlyph}>
                <View style={[styles.searchLens, dark && styles.darkSearchLens]} />
                <View style={[styles.searchHandle, dark && styles.darkSearchHandle]} />
              </View>
            </TouchableOpacity>
          </>
        )}
      </View>

      {/* Search Results */}
      {searchOpen ? (
        <View style={styles.searchResults}>
          {searchError ? (
            <Text style={[styles.noResults, dark && styles.darkText]}>Could not load programs. Try reopening search.</Text>
          ) : searchCatalog === null ? (
            <Text style={[styles.noResults, dark && styles.darkText]}>Loading programs…</Text>
          ) : searchResults.length === 0 ? (
            <Text style={[styles.noResults, dark && styles.darkText]}>No results found</Text>
          ) : (
            searchResults.map((result) => (
              <SearchResultCard
                key={result._id}
                label={result.title}
                category={result.category}
                dark={dark}
                onPress={() => {
                  closeSearch();
                  router.push({ pathname: '/program/[id]', params: { id: result._id } });
                }}
              />
            ))
          )}
        </View>
      ) : (
        <>
          {/* Filter Bar */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.filterBar}>
            {categories.map((filter) => (
              <TouchableOpacity
                key={filter}
                style={[
                  styles.filterChip,
                  dark && styles.darkFilterChip,
                  activeFilter === filter && styles.activeChip,
                ]}
                onPress={() => setActiveFilter(filter)}>
                <Text
                  style={[
                    styles.filterText,
                    dark && styles.darkFilterText,
                    activeFilter === filter && styles.activeFilterText,
                  ]}>
                  {filter}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          {/* Programs from API */}
          {loading ? (
            <View style={{ padding: 40, alignItems: 'center' }}>
              <Text style={[styles.sectionTitle, dark && styles.darkText]}>Loading...</Text>
            </View>
          ) : programs.length === 0 ? (
            <View style={{ padding: 40, alignItems: 'center' }}>
              <Text style={[styles.sectionTitle, dark && styles.darkText]}>No programs yet!</Text>
            </View>
          ) : (
            <View style={styles.section}>
              <View style={styles.cardList}>
                {programs.map((program) => (
                  <WorkoutCard
                    key={program._id}
                    label={program.title}
                    id={program._id}
                    dark={dark}
                    image={program.image}
                    onDelete={isAdmin ? () => {
                      setDeleteError('');
                      setPendingDelete(program);
                    } : undefined}
                  />
                ))}
              </View>
            </View>
          )}

          {/* Admin only: create a new program */}
          {isAdmin && (
            <TouchableOpacity style={styles.newProgramBtn} onPress={() => setShowNew(true)}>
              <Text style={styles.newProgramBtnText}>+ New Program</Text>
            </TouchableOpacity>
          )}
        </>
      )}

      {showNew && (
        <NewProgramModal
          categories={categories}
          onCategoryAdded={(name) => setCategories((current) => [...new Set([...current, name])])}
          dark={dark}
          onClose={() => setShowNew(false)}
          onCreated={(program) => {
            setActiveFilter(program.category);
            setRefreshKey((k) => k + 1);
          }}
        />
      )}
      <Modal
        visible={isAdmin && pendingDelete !== null}
        transparent
        animationType="fade"
        onRequestClose={() => { if (!deleting) setPendingDelete(null); }}>
        <View style={styles.deleteBackdrop}>
          <View style={[styles.deleteDialog, dark && styles.darkCard]} accessibilityViewIsModal>
            <Text style={[styles.deleteTitle, dark && styles.darkText]}>
              Delete {pendingDelete?.title}?
            </Text>
            <Text style={[styles.deleteDescription, dark && styles.darkSubText]}>
              This permanently removes the program and its schedule.
            </Text>
            {deleteError ? <Text accessibilityRole="alert" style={styles.deleteError}>{deleteError}</Text> : null}
            <View style={styles.deleteActions}>
              <TouchableOpacity
                accessibilityRole="button"
                disabled={deleting}
                style={styles.deleteAction}
                onPress={() => setPendingDelete(null)}>
                <Text style={[styles.deleteActionText, dark && styles.darkText]}>No</Text>
              </TouchableOpacity>
              <TouchableOpacity
                accessibilityRole="button"
                disabled={deleting}
                style={[styles.deleteAction, styles.deleteConfirm]}
                onPress={confirmDelete}>
                <Text style={[styles.deleteActionText, styles.deleteIconText]}>{deleting ? 'Deleting…' : 'Yes'}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  deleteIcon: { position: 'absolute', top: 8, right: 8, width: 44, height: 44, borderRadius: 22, backgroundColor: '#333', alignItems: 'center', justifyContent: 'center' },
  deleteIconText: { color: '#fff' },
  deleteGlyph: { fontSize: 26, lineHeight: 28, fontWeight: '600' },
  deleteBackdrop: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20, backgroundColor: 'rgba(0,0,0,0.6)' },
  deleteDialog: { width: '100%', maxWidth: 380, backgroundColor: '#fff', borderRadius: 14, padding: 20 },
  deleteTitle: { fontSize: 20, fontWeight: '700', color: '#111' },
  deleteDescription: { marginTop: 8, color: '#555' },
  deleteError: { marginTop: 12, color: '#dc2626' },
  deleteActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 8, marginTop: 16 },
  deleteAction: { minWidth: 64, minHeight: 44, paddingHorizontal: 12, alignItems: 'center', justifyContent: 'center', borderRadius: 8 },
  deleteConfirm: { backgroundColor: '#b91c1c' },
  deleteActionText: { fontSize: 16, fontWeight: '600', color: '#111' },
  container: {
    flex: 1,
    backgroundColor: '#f9f9f9',
    maxWidth: 600,
    alignSelf: 'center',
    width: '100%',
  },
  darkContainer: {
    backgroundColor: '#121212',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 80,
    paddingBottom: 10,
  },
  heading: {
    fontSize: 28,
    fontWeight: 'bold',
    letterSpacing: 2,
    color: '#111',
    flex: 1,
    textAlign: 'center',
  },
  darkText: {
    color: '#fff',
  },
  darkSubText: {
    color: '#aaa',
  },
  searchIcon: {
    fontSize: 22,
  },
  searchButton: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  searchGlyph: { width: 22, height: 22 },
  searchLens: { width: 15, height: 15, borderWidth: 2, borderRadius: 8, borderColor: '#111' },
  darkSearchLens: { borderColor: '#fff' },
  searchHandle: {
    position: 'absolute',
    width: 9,
    height: 2,
    borderRadius: 1,
    backgroundColor: '#111',
    left: 11,
    top: 15,
    transform: [{ rotate: '45deg' }],
  },
  darkSearchHandle: { backgroundColor: '#fff' },
  searchInput: {
    flex: 1,
    fontSize: 16,
    color: '#111',
    paddingVertical: 8,
    paddingHorizontal: 12,
    backgroundColor: '#f0f0f0',
    borderRadius: 10,
    marginRight: 10,
  },
  darkSearchInput: {
    color: '#fff',
    backgroundColor: '#2a2a2a',
  },
  searchResults: {
    padding: 20,
    gap: 12,
  },
  noResults: {
    textAlign: 'center',
    color: '#888',
    fontSize: 16,
    marginTop: 40,
  },
  searchResultCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 12,
    gap: 12,
    marginBottom: 10,
  },
  searchResultImage: {
    width: 50,
    height: 50,
    borderRadius: 8,
    backgroundColor: '#d0d0d0',
  },
  searchResultInfo: {
    flex: 1,
  },
  searchResultTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: '#111',
  },
  searchResultSubtitle: {
    fontSize: 13,
    color: '#888',
    marginTop: 2,
  },
  filterBar: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    gap: 8,
    flexDirection: 'row',
  },
  filterChip: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#ddd',
    backgroundColor: '#fff',
  },
  darkFilterChip: {
    backgroundColor: '#1e1e1e',
    borderColor: '#444',
  },
  activeChip: {
    backgroundColor: '#222',
    borderColor: '#222',
  },
  filterText: {
    fontSize: 14,
    color: '#555',
  },
  darkFilterText: {
    color: '#aaa',
  },
  activeFilterText: {
    color: '#fff',
    fontWeight: '600',
  },
  section: {
    marginTop: 24,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#111',
  },
  cardList: {
    paddingHorizontal: 20,
  },
  card: {
    width: '100%',
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: '#fff',
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
    marginBottom: 12,
  },
  darkCard: {
    backgroundColor: '#2a2a2a',
  },
  cardImagePlaceholder: {
    width: '100%',
    height: 150,
    backgroundColor: '#d0d0d0',
  },
  cardCover: { width: '100%', height: '100%' },
  darkCardImagePlaceholder: {
    backgroundColor: '#333',
  },
  cardTitle: {
    padding: 10,
    fontSize: 14,
    fontWeight: '600',
    color: '#111',
  },
  newProgramBtn: {
    margin: 20,
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#007AFF',
    alignItems: 'center',
  },
  newProgramBtnText: {
    color: '#007AFF',
    fontWeight: '600',
  },
});
