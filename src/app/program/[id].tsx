import { useCallback, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Dimensions,
  Image,
  TextInput,
} from 'react-native';
import { useFocusEffect, useLocalSearchParams, useRouter, Link } from 'expo-router';
import { useTheme } from '@/context/ThemeContext';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as ImagePicker from 'expo-image-picker';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import { fetchProgram, getCachedProgram, loginAdmin, ProgramImageAuthError, saveProgramImage } from '@/services/api';
import { getCompletedWorkoutIds } from '@/services/workoutProgress';
import { useEffect } from 'react';

const PROGRAMS: Record<string, any> = {
  'start-here-intro': {
    title: 'Intro to Training',
    image: null,
    description: 'Welcome! This is your starting point. Learn the fundamentals of calisthenics training and set yourself up for success.',
    duration: '1 week',
    frequency: '3x per week',
    time: '30-45 minutes',
    weeks: Array.from({ length: 1 }, (_, i) => ({
      week: i + 1,
      days: [
        { day: 1, title: `Workout ${i * 3 + 1}`, isRest: false },
        { day: 2, title: 'Rest Day', isRest: true },
        { day: 3, title: `Workout ${i * 3 + 2}`, isRest: false },
        { day: 4, title: 'Rest Day', isRest: true },
        { day: 5, title: `Workout ${i * 3 + 3}`, isRest: false },
        { day: 6, title: 'Rest Day', isRest: true },
        { day: 7, title: 'Rest Day', isRest: true },
      ],
    })),
  },
  'start-here-how-to': {
    title: 'How to Use the App',
    image: null,
    description: 'Learn how to navigate the app, track your workouts, and get the most out of your training experience.',
    duration: '1 week',
    frequency: 'As needed',
    time: '15-20 minutes',
    weeks: Array.from({ length: 1 }, (_, i) => ({
      week: i + 1,
      days: [
        { day: 1, title: `Workout ${i * 3 + 1}`, isRest: false },
        { day: 2, title: 'Rest Day', isRest: true },
        { day: 3, title: `Workout ${i * 3 + 2}`, isRest: false },
        { day: 4, title: 'Rest Day', isRest: true },
        { day: 5, title: `Workout ${i * 3 + 3}`, isRest: false },
        { day: 6, title: 'Rest Day', isRest: true },
        { day: 7, title: 'Rest Day', isRest: true },
      ],
    })),
  },
  'start-here-goals': {
    title: 'Set Your Goals',
    image: null,
    description: 'Define your fitness goals and create a personalized roadmap to achieve them.',
    duration: '1 week',
    frequency: 'As needed',
    time: '15-20 minutes',
    weeks: Array.from({ length: 1 }, (_, i) => ({
      week: i + 1,
      days: [
        { day: 1, title: `Workout ${i * 3 + 1}`, isRest: false },
        { day: 2, title: 'Rest Day', isRest: true },
        { day: 3, title: `Workout ${i * 3 + 2}`, isRest: false },
        { day: 4, title: 'Rest Day', isRest: true },
        { day: 5, title: `Workout ${i * 3 + 3}`, isRest: false },
        { day: 6, title: 'Rest Day', isRest: true },
        { day: 7, title: 'Rest Day', isRest: true },
      ],
    })),
  },
  'build-strength-beginner': {
    title: 'Build Strength - Beginner',
    image: null,
    description: 'Start building your foundation of strength. This program requires 0 pull ups and 0 push ups to begin.',
    duration: '8 weeks',
    frequency: '3x per week',
    time: '45-60 minutes',
    weeks: Array.from({ length: 8 }, (_, i) => ({
      week: i + 1,
      days: [
        { day: 1, title: `Workout ${i * 3 + 1}`, isRest: false },
        { day: 2, title: 'Rest Day', isRest: true },
        { day: 3, title: `Workout ${i * 3 + 2}`, isRest: false },
        { day: 4, title: 'Rest Day', isRest: true },
        { day: 5, title: `Workout ${i * 3 + 3}`, isRest: false },
        { day: 6, title: 'Rest Day', isRest: true },
        { day: 7, title: 'Rest Day', isRest: true },
      ],
    })),
  },
  'build-strength-intermediate': {
    title: 'Build Strength - Intermediate',
    image: null,
    description: 'Take your strength to the next level. Requires at least 5 pull ups and 20 push ups.',
    duration: '10 weeks',
    frequency: '3-4x per week',
    time: '60 minutes',
    weeks: Array.from({ length: 10 }, (_, i) => ({
      week: i + 1,
      days: [
        { day: 1, title: `Workout ${i * 3 + 1}`, isRest: false },
        { day: 2, title: 'Rest Day', isRest: true },
        { day: 3, title: `Workout ${i * 3 + 2}`, isRest: false },
        { day: 4, title: 'Rest Day', isRest: true },
        { day: 5, title: `Workout ${i * 3 + 3}`, isRest: false },
        { day: 6, title: 'Rest Day', isRest: true },
        { day: 7, title: 'Rest Day', isRest: true },
      ],
    })),
  },
  'build-strength-advanced': {
    title: 'Build Strength - Advanced',
    image: null,
    description: 'Elite strength training for experienced athletes. Requires 15+ pull ups and 40+ push ups.',
    duration: '12 weeks',
    frequency: '4-5x per week',
    time: '60-90 minutes',
    weeks: Array.from({ length: 12 }, (_, i) => ({
      week: i + 1,
      days: [
        { day: 1, title: `Workout ${i * 4 + 1}`, isRest: false },
        { day: 2, title: `Workout ${i * 4 + 2}`, isRest: false },
        { day: 3, title: 'Rest Day', isRest: true },
        { day: 4, title: `Workout ${i * 4 + 3}`, isRest: false },
        { day: 5, title: `Workout ${i * 4 + 4}`, isRest: false },
        { day: 6, title: 'Rest Day', isRest: true },
        { day: 7, title: 'Rest Day', isRest: true },
      ],
    })),
  },
  'muscle-up-beginner': {
    title: 'Muscle Up - Beginner',
    image: null,
    description: 'Start your muscle up journey. Build the pulling and pushing strength needed for your first muscle up.',
    duration: '8 weeks',
    frequency: '3x per week',
    time: '45-60 minutes',
    weeks: Array.from({ length: 8 }, (_, i) => ({
      week: i + 1,
      days: [
        { day: 1, title: `Workout ${i * 3 + 1}`, isRest: false },
        { day: 2, title: 'Rest Day', isRest: true },
        { day: 3, title: `Workout ${i * 3 + 2}`, isRest: false },
        { day: 4, title: 'Rest Day', isRest: true },
        { day: 5, title: `Workout ${i * 3 + 3}`, isRest: false },
        { day: 6, title: 'Rest Day', isRest: true },
        { day: 7, title: 'Rest Day', isRest: true },
      ],
    })),
  },
  'muscle-up-intermediate': {
    title: 'Muscle Up - Intermediate',
    image: null,
    description: 'You can do a muscle up but want to make it cleaner and stronger. This program refines your technique.',
    duration: '10 weeks',
    frequency: '3-4x per week',
    time: '60 minutes',
    weeks: Array.from({ length: 10 }, (_, i) => ({
      week: i + 1,
      days: [
        { day: 1, title: `Workout ${i * 3 + 1}`, isRest: false },
        { day: 2, title: 'Rest Day', isRest: true },
        { day: 3, title: `Workout ${i * 3 + 2}`, isRest: false },
        { day: 4, title: 'Rest Day', isRest: true },
        { day: 5, title: `Workout ${i * 3 + 3}`, isRest: false },
        { day: 6, title: 'Rest Day', isRest: true },
        { day: 7, title: 'Rest Day', isRest: true },
      ],
    })),
  },
  'muscle-up-advanced': {
    title: 'Muscle Up - Advanced',
    image: null,
    description: 'Master weighted muscle ups, ring muscle ups, and explosive variations.',
    duration: '12 weeks',
    frequency: '4x per week',
    time: '60-90 minutes',
    weeks: Array.from({ length: 12 }, (_, i) => ({
      week: i + 1,
      days: [
        { day: 1, title: `Workout ${i * 4 + 1}`, isRest: false },
        { day: 2, title: `Workout ${i * 4 + 2}`, isRest: false },
        { day: 3, title: 'Rest Day', isRest: true },
        { day: 4, title: `Workout ${i * 4 + 3}`, isRest: false },
        { day: 5, title: `Workout ${i * 4 + 4}`, isRest: false },
        { day: 6, title: 'Rest Day', isRest: true },
        { day: 7, title: 'Rest Day', isRest: true },
      ],
    })),
  },
  'handstand-beginner': {
    title: 'Handstand - Beginner',
    image: null,
    description: 'Learn to hold a wall handstand and build the wrist, shoulder, and core strength needed for freestanding balance.',
    duration: '8 weeks',
    frequency: '3x per week',
    time: '30-45 minutes',
    weeks: Array.from({ length: 8 }, (_, i) => ({
      week: i + 1,
      days: [
        { day: 1, title: `Workout ${i * 3 + 1}`, isRest: false },
        { day: 2, title: 'Rest Day', isRest: true },
        { day: 3, title: `Workout ${i * 3 + 2}`, isRest: false },
        { day: 4, title: 'Rest Day', isRest: true },
        { day: 5, title: `Workout ${i * 3 + 3}`, isRest: false },
        { day: 6, title: 'Rest Day', isRest: true },
        { day: 7, title: 'Rest Day', isRest: true },
      ],
    })),
  },
  'handstand-intermediate': {
    title: 'Handstand - Intermediate',
    image: null,
    description: 'Work towards a freestanding handstand. You should be comfortable holding a wall handstand for 30+ seconds.',
    duration: '10 weeks',
    frequency: '4x per week',
    time: '45-60 minutes',
    weeks: Array.from({ length: 10 }, (_, i) => ({
      week: i + 1,
      days: [
        { day: 1, title: `Workout ${i * 3 + 1}`, isRest: false },
        { day: 2, title: 'Rest Day', isRest: true },
        { day: 3, title: `Workout ${i * 3 + 2}`, isRest: false },
        { day: 4, title: 'Rest Day', isRest: true },
        { day: 5, title: `Workout ${i * 3 + 3}`, isRest: false },
        { day: 6, title: 'Rest Day', isRest: true },
        { day: 7, title: 'Rest Day', isRest: true },
      ],
    })),
  },
  'handstand-advanced': {
    title: 'Handstand - Advanced',
    image: null,
    description: 'Master handstand push ups, one arm handstand progressions, and handstand walking.',
    duration: '12 weeks',
    frequency: '4-5x per week',
    time: '60 minutes',
    weeks: Array.from({ length: 12 }, (_, i) => ({
      week: i + 1,
      days: [
        { day: 1, title: `Workout ${i * 4 + 1}`, isRest: false },
        { day: 2, title: `Workout ${i * 4 + 2}`, isRest: false },
        { day: 3, title: 'Rest Day', isRest: true },
        { day: 4, title: `Workout ${i * 4 + 3}`, isRest: false },
        { day: 5, title: `Workout ${i * 4 + 4}`, isRest: false },
        { day: 6, title: 'Rest Day', isRest: true },
        { day: 7, title: 'Rest Day', isRest: true },
      ],
    })),
  },
  'front-lever-beginner': {
    title: 'Front Lever - Beginner',
    image: null,
    description: 'Build the foundation for the front lever. Start with tuck progressions and core strength work.',
    duration: '8 weeks',
    frequency: '3x per week',
    time: '45-60 minutes',
    weeks: Array.from({ length: 8 }, (_, i) => ({
      week: i + 1,
      days: [
        { day: 1, title: `Workout ${i * 3 + 1}`, isRest: false },
        { day: 2, title: 'Rest Day', isRest: true },
        { day: 3, title: `Workout ${i * 3 + 2}`, isRest: false },
        { day: 4, title: 'Rest Day', isRest: true },
        { day: 5, title: `Workout ${i * 3 + 3}`, isRest: false },
        { day: 6, title: 'Rest Day', isRest: true },
        { day: 7, title: 'Rest Day', isRest: true },
      ],
    })),
  },
  'front-lever-intermediate': {
    title: 'Front Lever - Intermediate',
    image: null,
    description: 'Progress from tuck to advanced tuck front lever. Build the lat and core strength for a full front lever.',
    duration: '10 weeks',
    frequency: '3-4x per week',
    time: '60 minutes',
    weeks: Array.from({ length: 10 }, (_, i) => ({
      week: i + 1,
      days: [
        { day: 1, title: `Workout ${i * 3 + 1}`, isRest: false },
        { day: 2, title: 'Rest Day', isRest: true },
        { day: 3, title: `Workout ${i * 3 + 2}`, isRest: false },
        { day: 4, title: 'Rest Day', isRest: true },
        { day: 5, title: `Workout ${i * 3 + 3}`, isRest: false },
        { day: 6, title: 'Rest Day', isRest: true },
        { day: 7, title: 'Rest Day', isRest: true },
      ],
    })),
  },
  'front-lever-advanced': {
    title: 'Front Lever - Advanced',
    image: null,
    description: 'Achieve and hold a full front lever. Master front lever pulls and advanced variations.',
    duration: '12 weeks',
    frequency: '4x per week',
    time: '60-90 minutes',
    weeks: Array.from({ length: 12 }, (_, i) => ({
      week: i + 1,
      days: [
        { day: 1, title: `Workout ${i * 4 + 1}`, isRest: false },
        { day: 2, title: `Workout ${i * 4 + 2}`, isRest: false },
        { day: 3, title: 'Rest Day', isRest: true },
        { day: 4, title: `Workout ${i * 4 + 3}`, isRest: false },
        { day: 5, title: `Workout ${i * 4 + 4}`, isRest: false },
        { day: 6, title: 'Rest Day', isRest: true },
        { day: 7, title: 'Rest Day', isRest: true },
      ],
    })),
  },
  'mobility-hip': {
    title: 'Hip Mobility',
    image: null,
    description: 'Improve your hip flexibility and range of motion. Great for athletes who sit a lot or feel tight in their hips.',
    duration: '4 weeks',
    frequency: '3x per week',
    time: '20-30 minutes',
    weeks: Array.from({ length: 4 }, (_, i) => ({
      week: i + 1,
      days: [
        { day: 1, title: `Workout ${i * 3 + 1}`, isRest: false },
        { day: 2, title: 'Rest Day', isRest: true },
        { day: 3, title: `Workout ${i * 3 + 2}`, isRest: false },
        { day: 4, title: 'Rest Day', isRest: true },
        { day: 5, title: `Workout ${i * 3 + 3}`, isRest: false },
        { day: 6, title: 'Rest Day', isRest: true },
        { day: 7, title: 'Rest Day', isRest: true },
      ],
    })),
  },
  'mobility-shoulder': {
    title: 'Shoulder Mobility',
    image: null,
    description: 'Unlock your shoulder flexibility and reduce pain. Essential for handstands, muscle ups, and overhead work.',
    duration: '4 weeks',
    frequency: '3x per week',
    time: '20-30 minutes',
    weeks: Array.from({ length: 4 }, (_, i) => ({
      week: i + 1,
      days: [
        { day: 1, title: `Workout ${i * 3 + 1}`, isRest: false },
        { day: 2, title: 'Rest Day', isRest: true },
        { day: 3, title: `Workout ${i * 3 + 2}`, isRest: false },
        { day: 4, title: 'Rest Day', isRest: true },
        { day: 5, title: `Workout ${i * 3 + 3}`, isRest: false },
        { day: 6, title: 'Rest Day', isRest: true },
        { day: 7, title: 'Rest Day', isRest: true },
      ],
    })),
  },
  'mobility-full-body': {
    title: 'Full Body Flow',
    image: null,
    description: 'A complete mobility routine covering all major joints. Perfect as a daily practice or active recovery.',
    duration: '4 weeks',
    frequency: '4x per week',
    time: '30-45 minutes',
    weeks: Array.from({ length: 4 }, (_, i) => ({
      week: i + 1,
      days: [
        { day: 1, title: `Workout ${i * 3 + 1}`, isRest: false },
        { day: 2, title: 'Rest Day', isRest: true },
        { day: 3, title: `Workout ${i * 3 + 2}`, isRest: false },
        { day: 4, title: 'Rest Day', isRest: true },
        { day: 5, title: `Workout ${i * 3 + 3}`, isRest: false },
        { day: 6, title: 'Rest Day', isRest: true },
        { day: 7, title: 'Rest Day', isRest: true },
      ],
    })),
  },
};

export default function ProgramScreen() {
  const { id, tab, completedWorkoutId } = useLocalSearchParams();
  return (
    <ProgramDetails
      key={id as string}
      id={id as string}
      showWorkouts={tab === 'workouts'}
      completedWorkoutId={completedWorkoutId}
    />
  );
}

export function ProgramDetails({ id, showWorkouts, completedWorkoutId, preview }: {
  id: string;
  showWorkouts: boolean;
  completedWorkoutId?: string | string[];
  preview?: { program: any; completedIds: string[] };
}) {
  const { darkMode: dark, isAdmin } = useTheme();
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<'Overview' | 'Workouts'>(
    showWorkouts ? 'Workouts' : 'Overview'
  );

const [program, setProgram] = useState<any>(() => preview?.program ?? getCachedProgram(id));
const [loading, setLoading] = useState(!program);
const [savingImage, setSavingImage] = useState(false);
const [imageError, setImageError] = useState('');
const [pendingPhoto, setPendingPhoto] = useState<{ id: string; image: string } | null>(null);
const [photoUsername, setPhotoUsername] = useState('');
const [photoPassword, setPhotoPassword] = useState('');
const [completedWorkoutIds, setCompletedWorkoutIds] = useState<string[] | null>(preview?.completedIds ?? null);

useFocusEffect(useCallback(() => {
  if (preview) return;
  let active = true;
  const cached = getCachedProgram(id);
  if (cached) setProgram({ ...cached });
  const loadProgram = async () => {
    const data = await fetchProgram(id as string);
    if (active) {
      if (data) setProgram(data);
      setLoading(false);
    }
  };
  loadProgram();
  return () => { active = false; };
}, [id, preview]));

useEffect(() => {
  if (showWorkouts) setActiveTab('Workouts');
}, [showWorkouts]);

useFocusEffect(useCallback(() => {
  if (preview) return;
  let active = true;
  setCompletedWorkoutIds(null);
  getCompletedWorkoutIds().then((ids) => {
    if (active) setCompletedWorkoutIds(ids);
  });
  return () => { active = false; };
}, [id, completedWorkoutId, preview]));

const getWorkoutId = (week: number, day: number) => `${id as string}-w${week}-d${day}`;

const openDay = (workoutId: string, isRest: boolean) => {
  router.push({
    pathname: '/workout/[id]',
    params: { id: workoutId, programId: id as string, ...(isRest ? { restDay: 'true' } : {}) },
  });
};

if (loading) {
  return (
    <View style={[styles.container, dark && styles.darkContainer]}>
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <Text style={[styles.headerTitle, dark && styles.darkText]}>Loading...</Text>
      </View>
    </View>
  );
}

if (!program) {
  return (
    <View style={[styles.container, dark && styles.darkContainer]}>
      <View style={[styles.header, dark && styles.darkHeader]}>
        <Link href="/explore" asChild>
          <TouchableOpacity>
            <Text style={[styles.backArrow, dark && styles.darkText]}>←</Text>
          </TouchableOpacity>
        </Link>
        <Text style={[styles.headerTitle, dark && styles.darkText]}>Coming Soon</Text>
        <View style={{ width: 24 }} />
      </View>
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <Text style={{ fontSize: 48 }}>🚧</Text>
        <Text style={[styles.headerTitle, dark && styles.darkText, { marginTop: 16 }]}>
          This program is coming soon!
        </Text>
      </View>
    </View>
  );
}

  const weeks: { week: number; days: { day: number; title: string; isRest: boolean }[] }[] =
    program.weeks ?? [];
  const schedule = weeks.flatMap(({ week, days }) =>
    days.map((day) => ({ id: getWorkoutId(week, day.day), isRest: day.isRest }))
  );
  const completedDays = new Set(completedWorkoutIds);
  const lastCompletedIndex = schedule.reduce(
    (lastIndex, day, index) => completedDays.has(day.id) ? index : lastIndex,
    -1
  );
  const resumeDay =
    schedule[lastCompletedIndex + 1] ?? schedule.find((day) => !completedDays.has(day.id));
  const canContinue = completedWorkoutIds !== null && !!resumeDay;
  const isStart = activeTab === 'Overview' && lastCompletedIndex === -1;

  const chooseProgramImage = async () => {
    if (!isAdmin || savingImage) return;
    setImageError('');
    setSavingImage(true);
    try {
      // Open directly from the tap so the browser allows the file chooser.
      const selection = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'] });
      if (selection.canceled) return;

      const photo = selection.assets[0];
      const editor = ImageManipulator.manipulate(photo.uri);
      if (Math.max(photo.width, photo.height) > 1200) {
        editor.resize(photo.width >= photo.height ? { width: 1200 } : { height: 1200 });
      }
      const resized = await editor.renderAsync();
      const file = await resized.saveAsync({ format: SaveFormat.JPEG, compress: 0.75, base64: true });
      if (!file.base64) throw new Error('Could not read this photo. Try another image.');
      const image = `data:image/jpeg;base64,${file.base64}`;
      const programId = program._id;
      const token = await AsyncStorage.getItem('adminToken');
      if (token) {
        try {
          await uploadPhoto({ id: programId, image }, token);
          return;
        } catch (error) {
          if (!(error instanceof ProgramImageAuthError)) throw error;
        }
      }
      setPendingPhoto({ id: programId, image });
    } catch (error) {
      setImageError(error instanceof Error ? error.message : 'Could not save the program photo.');
    } finally {
      setSavingImage(false);
    }
  };

  const uploadPhoto = async (photo: { id: string; image: string }, token: string) => {
    await saveProgramImage(photo.id, photo.image, token);
    setProgram((current: typeof program) =>
      current?._id === photo.id ? { ...current, image: photo.image } : current
    );
    setPendingPhoto(null);
  };

  const signInAndSavePhoto = async () => {
    if (!pendingPhoto || pendingPhoto.id !== program._id || savingImage) return;
    setSavingImage(true);
    setImageError('');
    try {
      const result = await loginAdmin(photoUsername.trim(), photoPassword);
      if (!result?.token || result.isAdmin !== true) {
        throw new Error(result === null ? 'Could not reach the API.' : 'Enter valid admin credentials.');
      }
      await AsyncStorage.setItem('adminToken', result.token);
      await uploadPhoto(pendingPhoto, result.token);
    } catch (error) {
      setImageError(error instanceof Error ? error.message : 'Could not save the program photo.');
    } finally {
      setPhotoPassword('');
      setSavingImage(false);
    }
  };

  return (
    <View style={[styles.container, dark && styles.darkContainer]}>
      {/* Header */}
      <View style={[styles.header, dark && styles.darkHeader]}>
<Link href="/explore" asChild>
  <TouchableOpacity>
    <Text style={[styles.backArrow, dark && styles.darkText]}>←</Text>
  </TouchableOpacity>
</Link>
        <Text style={[styles.headerTitle, dark && styles.darkText]}>
          {program.title.toUpperCase()}
        </Text>
        <View style={{ width: 24 }} />
      </View>

      {/* Tabs */}
      <View style={[styles.tabBar, dark && styles.darkTabBar]}>
        {(['Overview', 'Workouts'] as const).map((tab) => (
          <TouchableOpacity
            key={tab}
            style={[styles.tab, activeTab === tab && styles.activeTab]}
            onPress={() => setActiveTab(tab)}>
            <Text style={[styles.tabText, dark && styles.darkText, activeTab === tab && styles.activeTabText]}>
              {tab}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Content */}
      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {activeTab === 'Overview' ? (
          <View style={styles.overviewContent}>
            <TouchableOpacity
              style={styles.heroImage}
              disabled={!isAdmin || savingImage}
              accessibilityRole={isAdmin ? 'button' : undefined}
              accessibilityLabel={isAdmin ? 'Choose program photo' : undefined}
              onPress={chooseProgramImage}>
              {program.image ? (
                <Image source={{ uri: program.image }} style={styles.programPhoto} resizeMode="cover" accessibilityLabel={program.title} />
              ) : (
                <Text style={styles.heroImageLabel}>{program.title}</Text>
              )}
              {isAdmin && (
                <Text style={styles.imageAction}>
                  {savingImage ? 'Choosing or saving…' : program.image ? 'Change photo' : 'Add photo'}
                </Text>
              )}
            </TouchableOpacity>
            {isAdmin && pendingPhoto?.id === program._id && (
              <View style={[styles.card, dark && styles.darkCard]}>
                <Text style={[styles.cardLabel, dark && styles.darkText]}>Sign in to save your selected photo</Text>
                <TextInput
                  accessibilityLabel="Admin username"
                  placeholder="Admin username"
                  placeholderTextColor="#888"
                  autoCapitalize="none"
                  value={photoUsername}
                  onChangeText={setPhotoUsername}
                  style={[styles.photoLoginInput, dark && styles.darkText]}
                />
                <TextInput
                  accessibilityLabel="Admin password"
                  placeholder="Admin password"
                  placeholderTextColor="#888"
                  secureTextEntry
                  value={photoPassword}
                  onChangeText={setPhotoPassword}
                  style={[styles.photoLoginInput, dark && styles.darkText]}
                />
                <TouchableOpacity
                  accessibilityRole="button"
                  style={[styles.startButton, styles.continueButton]}
                  disabled={savingImage}
                  onPress={signInAndSavePhoto}>
                  <Text style={styles.startButtonText}>{savingImage ? 'Saving…' : 'Sign in and save photo'}</Text>
                </TouchableOpacity>
              </View>
            )}
            {!!imageError && <Text accessibilityRole="alert" style={dark ? styles.darkText : undefined}>{imageError}</Text>}

            {/* Description */}
            <View style={[styles.card, dark && styles.darkCard]}>
              <Text style={[styles.cardLabel, dark && styles.darkText]}>Description</Text>
              <Text style={[styles.cardText, dark && styles.darkSubText]}>{program.description}</Text>
            </View>

            {/* Duration */}
            <View style={[styles.card, dark && styles.darkCard]}>
              <Text style={[styles.cardLabel, dark && styles.darkText]}>
                Duration:{' '}
                <Text style={styles.cardValue}>
                  {weeks.length === 1 ? '1 week' : `${weeks.length} weeks`}
                </Text>
              </Text>
            </View>

            {/* Frequency */}
            <View style={[styles.card, dark && styles.darkCard]}>
              <Text style={[styles.cardLabel, dark && styles.darkText]}>Frequency</Text>
              <Text style={[styles.cardText, dark && styles.darkSubText]}>{program.frequency}</Text>
              <Text style={[styles.cardText, dark && styles.darkSubText]}>{program.time}</Text>
            </View>
          </View>
        ) : (
          <View style={styles.workoutsContent}>
            {weeks.map((weekData) => (
              <View key={weekData.week}>
                <Text style={[styles.weekTitle, dark && styles.darkText]}>
                  WEEK {weekData.week}
                </Text>
                {weekData.days.map((day) => {
                    const workoutId = getWorkoutId(weekData.week, day.day);
                    const completed = completedDays.has(workoutId);
                    return (
                        <TouchableOpacity
                          key={day.day}
                          accessibilityRole="button"
                          style={[styles.dayCard, dark && styles.darkCard, completed && styles.completedDayCard]}
                          onPress={() => openDay(workoutId, day.isRest)}>
                          <View>
                            <Text style={[styles.dayLabel, dark && styles.darkSubText]}>
                              Day {day.day}{completed ? ' · Complete' : ''}
                            </Text>
                            <Text style={[styles.dayTitle, dark && styles.darkText]}>
                              {(!day.isRest && program.workoutTitles?.[workoutId]?.trim()) || day.title}
                            </Text>
                          </View>
                        </TouchableOpacity>
                    );
                })}
              </View>
            ))}
          </View>
        )}
        <View style={{ height: 100 }} />
      </ScrollView>

      {/* Start Button */}
      <View style={styles.footer}>
        <TouchableOpacity
          accessibilityRole="button"
          disabled={!canContinue}
          style={[
            styles.startButton,
            canContinue && styles.continueButton,
            !canContinue && styles.disabledStartButton,
          ]}
          onPress={() => {
            if (resumeDay) openDay(resumeDay.id, resumeDay.isRest);
          }}>
          <Text style={styles.startButtonText}>
            {completedWorkoutIds === null
              ? 'Loading progress…'
              : schedule.length === 0
                ? 'No scheduled days'
                : !resumeDay
                  ? 'Program Complete'
                  : isStart
                    ? 'Start Program'
                    : 'Continue Program'}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { 
  flex: 1, 
  backgroundColor: '#f2f2f2',
  maxWidth: 600,
  alignSelf: 'center',
  width: '100%',
},
  darkContainer: { backgroundColor: '#121212' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 60,
    paddingBottom: 16,
    backgroundColor: '#f2f2f2',
  },
  darkHeader: { backgroundColor: '#121212' },
  backArrow: { fontSize: 24, color: '#111' },
  darkText: { color: '#fff' },
  darkSubText: { color: '#aaa' },
  headerTitle: { fontSize: 18, fontWeight: 'bold', color: '#111' },
  tabBar: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: '#ddd',
    backgroundColor: '#f2f2f2',
  },
darkTabBar: { backgroundColor: '#121212', borderBottomColor: '#444' },
  tab: { flex: 1, paddingVertical: 12, alignItems: 'center' },
  activeTab: { borderBottomWidth: 3, borderBottomColor: '#007AFF' },
  tabText: { fontSize: 15, color: '#999' },
  activeTabText: { color: '#007AFF', fontWeight: '700' },
  content: { flex: 1 },
  overviewContent: { padding: 16, gap: 12 },
 heroImage: {
  width: '100%',
  height: 220,
  backgroundColor: '#ccc',
  borderRadius: 12,
  marginBottom: 4,
  alignItems: 'center',
  justifyContent: 'center',
},
programPhoto: { ...StyleSheet.absoluteFillObject, width: '100%', height: '100%' },
photoLoginInput: { borderWidth: 1, borderColor: '#888', borderRadius: 8, padding: 10, color: '#111' },
imageAction: {
  position: 'absolute',
  bottom: 12,
  right: 12,
  backgroundColor: '#222',
  color: '#fff',
  padding: 10,
  borderRadius: 8,
},
heroImageLabel: {
  fontSize: 16,
  fontWeight: '600',
  color: '#555',
},
  card: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    gap: 6,
  },
  darkCard: { backgroundColor: '#1e1e1e' },
  cardLabel: { fontSize: 16, fontWeight: 'bold', color: '#111' },
  cardValue: { fontWeight: 'normal' },
  cardText: { fontSize: 15, color: '#555' },
  workoutsContent: { padding: 16 },
  weekTitle: {
    fontSize: 13,
    fontWeight: 'bold',
    color: '#111',
    marginTop: 20,
    marginBottom: 10,
    letterSpacing: 1,
  },
  dayCard: {
    backgroundColor: '#111',
    borderRadius: 12,
    padding: 20,
    marginBottom: 10,
  },
  completedDayCard: { backgroundColor: '#595959' },
  dayLabel: { fontSize: 13, color: '#aaa', marginBottom: 4 },
  dayTitle: { fontSize: 16, fontWeight: 'bold', color: '#fff' },
  footer: { padding: 16, paddingBottom: 32 },
  startButton: {
    backgroundColor: '#111',
    borderRadius: 30,
    padding: 18,
    alignItems: 'center',
  },
  startButtonText: { color: '#fff', fontSize: 16, fontWeight: 'bold' },
  disabledStartButton: { opacity: 0.6 },
  continueButton: { backgroundColor: '#dc2626' },
});
