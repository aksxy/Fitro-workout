const BASE_URL = 'https://oss.exercisedb.dev/api/v1';

export interface Exercise {
  exerciseId: string;
  name: string;
  bodyParts: string[];
  equipments: string[];
  targetMuscles: string[];
  secondaryMuscles: string[];
  gifUrl: string;
  instructions: string[];
}

export interface SearchExercise {
  exerciseId: string;
  name: string;
  gifUrl: string;
}

export interface PaginationMeta {
  total: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
  nextCursor?: string;
  previousCursor?: string;
}

export interface ExerciseResponse {
  success: boolean;
  meta: PaginationMeta;
  data: Exercise[];
}

export interface SearchResponse {
  success: boolean;
  data: SearchExercise[];
}

export const exerciseService = {
  async fetchExercises(params: {
    name?: string;
    targetMuscles?: string;
    bodyParts?: string;
    equipments?: string;
    limit?: number;
    after?: string;
    before?: string;
  } = {}): Promise<ExerciseResponse> {
    const query = new URLSearchParams();
    if (params.name) query.append('name', params.name);
    if (params.targetMuscles) query.append('targetMuscles', params.targetMuscles);
    if (params.bodyParts) query.append('bodyParts', params.bodyParts);
    if (params.equipments) query.append('equipments', params.equipments);
    if (params.limit) query.append('limit', params.limit.toString());
    if (params.after) query.append('after', params.after);
    if (params.before) query.append('before', params.before);

    const response = await fetch(`${BASE_URL}/exercises?${query.toString()}`);
    if (!response.ok) throw new Error('Failed to fetch exercises');
    return response.json();
  },

  async searchExercises(search: string, threshold: number = 0.5): Promise<SearchResponse> {
    const query = new URLSearchParams({ search, threshold: threshold.toString() });
    const response = await fetch(`${BASE_URL}/exercises/search?${query.toString()}`);
    if (!response.ok) throw new Error('Failed to search exercises');
    return response.json();
  },

  async getExerciseById(id: string): Promise<{ success: boolean; data: Exercise }> {
    const response = await fetch(`${BASE_URL}/exercises/${id}`);
    if (!response.ok) throw new Error('Failed to fetch exercise details');
    return response.json();
  },

  async getBodyParts(): Promise<{ success: boolean; data: { name: string }[] }> {
    const response = await fetch(`${BASE_URL}/bodyparts`);
    if (!response.ok) throw new Error('Failed to fetch body parts');
    return response.json();
  },

  async getMuscles(): Promise<{ success: boolean; data: { name: string }[] }> {
    const response = await fetch(`${BASE_URL}/muscles`);
    if (!response.ok) throw new Error('Failed to fetch muscles');
    return response.json();
  },

  async getEquipments(): Promise<{ success: boolean; data: { name: string }[] }> {
    const response = await fetch(`${BASE_URL}/equipments`);
    if (!response.ok) throw new Error('Failed to fetch equipments');
    return response.json();
  },
};
