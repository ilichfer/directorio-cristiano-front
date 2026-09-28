import api from './api';

export const categoryService = {
  async getAll(): Promise<string[]> {
    const { data } = await api.get('/categories');
    return data;
  },

  async getZones(): Promise<string[]> {
    const { data } = await api.get('/zones');
    return data;
  },
};
