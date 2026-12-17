import AsyncStorage from '@react-native-async-storage/async-storage';

const COMPLETED_WORKOUTS_KEY = 'completedWorkoutIds';
let pendingWrite = Promise.resolve();

export const getCompletedWorkoutIds = async (): Promise<string[]> => {
  try {
    const saved = await AsyncStorage.getItem(COMPLETED_WORKOUTS_KEY);
    return saved ? JSON.parse(saved) : [];
  } catch (error) {
    console.error('Error loading workout progress:', error);
    return [];
  }
};

export const setWorkoutCompleted = (workoutId: string, completed: boolean) => {
  const result = pendingWrite.then(async () => {
    try {
      const saved = await AsyncStorage.getItem(COMPLETED_WORKOUTS_KEY);
      const completedIds: string[] = saved ? JSON.parse(saved) : [];
      const nextIds = completed
        ? [...new Set([...completedIds, workoutId])]
        : completedIds.filter((id) => id !== workoutId);
      await AsyncStorage.setItem(COMPLETED_WORKOUTS_KEY, JSON.stringify(nextIds));
      return true;
    } catch (error) {
      console.error('Error saving workout progress:', error);
      return false;
    }
  });
  pendingWrite = result.then(() => undefined);
  return result;
};
