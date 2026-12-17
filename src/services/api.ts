const API_URL = 'http://localhost:5000/api';
export const DEFAULT_PROGRAM_CATEGORIES = ['Skills', 'Mobility', 'Cardio', 'Strength', 'Muscle Growth'];

export const fetchProgramCategories = async (): Promise<string[]> => {
  const response = await fetch(`${API_URL}/categories`);
  if (!response.ok) throw new Error('Could not load categories.');
  return response.json();
};

export const createProgramCategory = async (name: string, token: string): Promise<{ name: string }> => {
  const response = await fetch(`${API_URL}/categories`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({ name }),
  });
  const result = await response.json().catch(() => null);
  if (!response.ok) throw new Error(result?.message ?? 'Could not save the category.');
  return result;
};
let lastProgram: { id: string; data: any } | undefined;

export const getCachedProgram = (id: string) =>
  lastProgram?.id === id ? lastProgram.data : null;

export const cacheProgramWorkoutTitle = (programId: string, workoutId: string, title: string) => {
  if (lastProgram?.id !== programId) return;
  lastProgram.data.workoutTitles = {
    ...lastProgram.data.workoutTitles,
    [workoutId]: title,
  };
};

export const deleteProgram = async (id: string, token: string) => {
  const response = await fetch(`${API_URL}/programs/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!response.ok) {
    const result = await response.json().catch(() => null);
    throw new Error(result?.message ?? 'Could not delete the program.');
  }
  if (lastProgram?.id === id) lastProgram = undefined;
};

export const fetchProgram = async (id: string) => {
  try {
    const response = await fetch(`${API_URL}/programs/${encodeURIComponent(id)}`);
    if (!response.ok) return null;
    const data = await response.json();
    lastProgram = { id, data };
    return data;
  } catch (err) {
    console.error('Error fetching program:', err);
    return null;
  }
};

export class ProgramImageAuthError extends Error {}

export const fetchWorkoutHeaderImage = async (id: string): Promise<string | null> => {
  const response = await fetch(`${API_URL}/programs/${encodeURIComponent(id)}/workout-header`);
  if (!response.ok) return null;
  const data = await response.json();
  return data.image ?? null;
};

export const saveProgramImage = async (
  id: string,
  image: string,
  token: string,
  target: 'image' | 'workout-header' = 'image'
) => {
  const response = await fetch(`${API_URL}/programs/${encodeURIComponent(id)}/${target}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({ image }),
  });
  if (!response.ok) {
    if (response.status === 401 || response.status === 403) {
      throw new ProgramImageAuthError('Sign in as an admin to save the selected photo.');
    }
    const error = await response.json().catch(() => null);
    if (response.status === 404 && !error) {
      throw new Error('The running Fitness API does not have photo uploads enabled. Restart the API from the fitness-api folder and try again.');
    }
    throw new Error(error?.message ?? 'Could not save the program photo.');
  }
};

export const fetchAllPrograms = async ({ throwOnError = false } = {}) => {
  try {
    const response = await fetch(`${API_URL}/programs`);
    if (!response.ok) throw new Error('Could not load programs.');
    const data = await response.json();
    return data;
  } catch (err) {
    if (throwOnError) throw err;
    console.error('Error fetching programs:', err);
    return [];
  }
};

export const fetchProgramsByCategory = async (category: string) => {
  try {
    const response = await fetch(`${API_URL}/programs?category=${encodeURIComponent(category)}`);
    if (!response.ok) return [];
    const data = await response.json();
    return data;
  } catch (err) {
    console.error('Error fetching programs by category:', err);
    return [];
  }
};

export const fetchWorkout = async (id: string) => {
  try {
    const response = await fetch(`${API_URL}/workouts/${id}`);
    if (!response.ok) return null;
    const data = await response.json();
    return data;
  } catch (err) {
    console.error('Error fetching workout:', err);
    return null;
  }
};

export const createProgram = async (program: any) => {
  try {
    const response = await fetch(`${API_URL}/programs`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(program),
    });
    const data = await response.json();
    return data;
  } catch (err) {
    console.error('Error creating program:', err);
    return null;
  }
};

export const createWorkout = async (workout: any) => {
  try {
    const response = await fetch(`${API_URL}/workouts`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(workout),
    });
    const data = await response.json();
    return data;
  } catch (err) {
    console.error('Error creating workout:', err);
    return null;
  }
};

export const loginAdmin = async (username: string, password: string) => {
  try {
    const response = await fetch(`${API_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password }),
    });
    const data = await response.json();
    return data;
  } catch (err) {
    console.error('Error logging in:', err);
    return null;
  }
};

export const registerAdmin = async (username: string, password: string) => {
  try {
    const response = await fetch(`${API_URL}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password }),
    });
    const data = await response.json();
    return data;
  } catch (err) {
    console.error('Error registering:', err);
    return null;
  }
};

export const updateWorkout = async (id: string, updates: any) => {
  try {
    const response = await fetch(`${API_URL}/workouts/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updates),
    });
    return await response.json();
  } catch (err) {
    console.error('Error updating workout:', err);
    return null;
  }
};
