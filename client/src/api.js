import axios from 'axios'

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1',
})

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('uvce-token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

api.interceptors.response.use(
  (response) => response,
  (error) => Promise.reject(new Error(error.response?.data?.error?.message || 'Could not connect to the classroom service.')),
)

export const getClassrooms = () => api.get('/classrooms').then(({ data }) => data.classrooms)
export const getHistory = (classroomId) => api.get(`/classrooms/${classroomId}/history`).then(({ data }) => data.history)
