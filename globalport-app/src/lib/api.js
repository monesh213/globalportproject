import { demoApi } from './demoApi.js';
import { httpApi } from './httpApi.js';

export const api = import.meta.env.VITE_API_URL ? httpApi : demoApi;
