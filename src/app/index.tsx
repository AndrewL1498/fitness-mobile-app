import { useCallback, useState } from 'react';
import { useFocusEffect, useRouter } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { fetchAllPrograms } from '@/services/api';
import { getCompletedWorkoutIds } from '@/services/workoutProgress';
import { useTheme } from '@/context/ThemeContext';

type Program = {
  _id: string;
  title: string;
  weeks?: { week: number; days: { day: number }[] }[];
};

const resources = [
  { title: 'Skill training', description: 'Explore calisthenics skill programs.', category: 'Skills', icon: '◇' },
  { title: 'Build strength', description: 'Browse strength training programs.', category: 'Strength', icon: '＋' },
  { title: 'Move better', description: 'Find mobility routines.', category: 'Mobility', icon: '↗' },
];

export default function HomeScreen() {
  const router = useRouter();
  const { isAdmin, logoutAdmin } = useTheme();
  const [loggingOut, setLoggingOut] = useState(false);
  const [logoutError, setLogoutError] = useState('');
  const [programs, setPrograms] = useState<Program[]>([]);
  const [completedIds, setCompletedIds] = useState<string[]>([]);

  useFocusEffect(useCallback(() => {
    let active = true;
    Promise.all([fetchAllPrograms(), getCompletedWorkoutIds()]).then(([programs, ids]) => {
      if (active) {
        setPrograms(programs);
        setCompletedIds(ids);
      }
    });
    return () => { active = false; };
  }, []));

  const completed = new Set(completedIds);
  const training = programs.map((program) => {
    const dayIds = (program.weeks ?? []).flatMap(({ week, days }) =>
      days.map(({ day }) => `${program._id}-w${week}-d${day}`)
    );
    return { program, total: dayIds.length, done: dayIds.filter((id) => completed.has(id)).length };
  });
  const inProgress = training.find(({ done, total }) => done > 0 && done < total);
  const featured = inProgress ?? training.find(({ done, total }) => done < total);

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <View style={styles.brandMark} accessible={false}>
          <Text style={styles.brandMarkText}>AAA</Text>
        </View>
        <View style={styles.brandCopy}>
          <Text style={styles.brandName}>ANDREW AURORA ATHLETICS</Text>
          <Text style={styles.title} accessibilityRole="header">Academy</Text>
        </View>
        {isAdmin && (
          <Pressable
            accessibilityRole="button"
            disabled={loggingOut}
            style={({ pressed }) => [styles.logoutButton, (pressed || loggingOut) && styles.pressed]}
            onPress={async () => {
              setLoggingOut(true);
              setLogoutError('');
              try {
                await logoutAdmin();
              } catch {
                setLogoutError('Could not log out. Try again.');
              } finally {
                setLoggingOut(false);
              }
            }}>
            <Text style={styles.logoutText}>{loggingOut ? 'Logging out…' : 'Log out'}</Text>
          </Pressable>
        )}
      </View>
      {isAdmin && !!logoutError && <Text accessibilityRole="alert" style={styles.logoutError}>{logoutError}</Text>}

      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle} accessibilityRole="header">Your training</Text>
        <Pressable accessibilityRole="link" onPress={() => router.navigate('/explore')} style={styles.viewAll}>
          <Text style={styles.viewAllText}>View all</Text>
        </Pressable>
      </View>
      <Pressable
        accessibilityRole="link"
        onPress={() => {
          if (featured) {
            router.push({
              pathname: '/program/[id]',
              params: { id: featured.program._id, tab: 'workouts' },
            });
          } else {
            router.navigate('/explore');
          }
        }}
        style={({ pressed }) => [styles.hero, pressed && styles.pressed]}>
        <View pointerEvents="none" style={styles.heroArtwork}>
          <View style={[styles.ring, styles.outerRing]} />
          <View style={[styles.ring, styles.innerRing]} />
          <View style={styles.artLine} />
        </View>
        <View style={styles.heroLabel}>
          <View style={styles.accentDot} />
          <Text style={styles.heroLabelText}>{inProgress ? 'IN PROGRESS' : 'TRAINING PROGRAMS'}</Text>
        </View>
        <View style={styles.heroBottom}>
          <View style={styles.heroCopy}>
            <Text style={styles.heroTitle}>{featured?.program.title ?? 'Find your program'}</Text>
            <Text style={styles.heroDetail}>
              {inProgress ? `${inProgress.done} of ${inProgress.total} days complete` : featured ? 'View workouts' : 'Browse the training library'}
            </Text>
          </View>
          <View style={styles.heroArrow}>
            <Text style={styles.heroArrowText}>→</Text>
          </View>
        </View>
      </Pressable>

      <Text style={[styles.sectionTitle, styles.resourcesHeading]} accessibilityRole="header">Featured resources</Text>
      <View style={styles.resources}>
        {resources.map(({ title, description, category, icon }) => (
          <Pressable
            key={category}
            accessibilityRole="link"
            onPress={() => router.navigate({ pathname: '/explore', params: { category } })}
            style={({ pressed }) => [styles.resource, pressed && styles.pressed]}>
            <View style={styles.resourceIcon} accessible={false}>
              <Text style={styles.resourceSymbol}>{icon}</Text>
            </View>
            <View style={styles.resourceCopy}>
              <Text style={styles.resourceTitle}>{title}</Text>
              <Text style={styles.resourceDescription}>{description}</Text>
            </View>
            <Text style={styles.chevron} accessible={false}>›</Text>
          </Pressable>
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  logoutButton: { minHeight: 44, paddingHorizontal: 12, borderWidth: 1, borderColor: '#643139', borderRadius: 10, justifyContent: 'center' },
  logoutText: { color: '#ff9c9e', fontSize: 14, fontWeight: '700' },
  logoutError: { color: '#ff9c9e', marginBottom: 12 },
  screen: { flex: 1, backgroundColor: '#121212' },
  content: { width: '100%', maxWidth: 600, alignSelf: 'center', padding: 20, paddingTop: 48, paddingBottom: 28 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 14, marginBottom: 32 },
  brandMark: { width: 50, height: 50, borderRadius: 14, backgroundColor: '#a51d29', alignItems: 'center', justifyContent: 'center' },
  brandMarkText: { color: '#fff', fontSize: 15, fontWeight: '900', letterSpacing: 0.5 },
  brandCopy: { flex: 1 },
  brandName: { color: '#c9c2bf', fontSize: 11, fontWeight: '700', letterSpacing: 1.5 },
  title: { color: '#fff', fontSize: 34, fontWeight: '800', letterSpacing: -1 },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginBottom: 10 },
  sectionTitle: { color: '#fff', fontSize: 22, fontWeight: '700', letterSpacing: -0.4 },
  viewAll: { minHeight: 44, justifyContent: 'center' },
  viewAllText: { color: '#ff9c9e', fontSize: 14, fontWeight: '700' },
  hero: { minHeight: 210, justifyContent: 'space-between', gap: 32, padding: 20, borderRadius: 20, backgroundColor: '#2c191c', borderWidth: 1, borderColor: '#643139', overflow: 'hidden' },
  heroArtwork: { position: 'absolute', top: 0, right: 0, bottom: 0, width: '48%' },
  ring: { position: 'absolute', borderWidth: 1, borderColor: '#74383e' },
  outerRing: { width: 250, height: 250, borderRadius: 125, right: -105, top: -110 },
  innerRing: { width: 188, height: 188, borderRadius: 94, right: -74, top: -79 },
  artLine: { position: 'absolute', height: 1, width: 240, right: -65, top: 71, backgroundColor: '#74383e', transform: [{ rotate: '-30deg' }] },
  heroLabel: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  accentDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: '#ff8388' },
  heroLabelText: { color: '#ffb1b4', fontSize: 11, fontWeight: '800', letterSpacing: 1.5 },
  heroBottom: { flexDirection: 'row', alignItems: 'flex-end', gap: 14 },
  heroCopy: { flex: 1 },
  heroTitle: { color: '#fff', fontSize: 30, fontWeight: '800', letterSpacing: -0.8 },
  heroDetail: { color: '#e3c4c5', fontSize: 14, marginTop: 6 },
  heroArrow: { width: 44, height: 44, borderRadius: 22, backgroundColor: '#a51d29', alignItems: 'center', justifyContent: 'center' },
  heroArrowText: { color: '#fff', fontSize: 22 },
  resourcesHeading: { marginTop: 30, marginBottom: 12 },
  resources: { gap: 10 },
  resource: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 78, padding: 12, borderRadius: 14, borderWidth: 1, borderColor: '#343434', backgroundColor: '#202020' },
  resourceIcon: { backgroundColor: '#382326', width: 44, height: 44, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  resourceSymbol: { fontSize: 22, color: '#ffacaf' },
  resourceCopy: { flex: 1 },
  resourceTitle: { color: '#fff', fontSize: 16, fontWeight: '700' },
  resourceDescription: { color: '#c1bdbb', fontSize: 13, marginTop: 3 },
  chevron: { color: '#ffacaf', fontSize: 24 },
  pressed: { opacity: 0.8 },
});
