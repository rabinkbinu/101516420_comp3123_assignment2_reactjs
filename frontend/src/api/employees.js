/**
 * Employee API calls. All of them go through the shared Axios instance,
 * so the JWT is attached automatically.
 */
import api from './client';

export async function fetchEmployees() {
  const { data } = await api.get('/emp/employees');
  return data;
}

/** Backend search (not browser filtering). Empty params are not sent. */
export async function searchEmployees({ department, position }) {
  const params = {};
  if (department?.trim()) params.department = department.trim();
  if (position?.trim()) params.position = position.trim();
  const { data } = await api.get('/emp/employees/search', { params });
  return data;
}

export async function fetchEmployee(id) {
  const { data } = await api.get(`/emp/employees/${encodeURIComponent(id)}`);
  return data;
}

/** formData is a FormData (multipart/form-data) that may include "profile_picture". */
export async function createEmployee(formData) {
  const { data } = await api.post('/emp/employees', formData);
  return data;
}

export async function updateEmployee(id, formData) {
  const { data } = await api.put(`/emp/employees/${encodeURIComponent(id)}`, formData);
  return data;
}

/** Assignment 1 form: DELETE /emp/employees?eid=xxx */
export async function deleteEmployee(id) {
  await api.delete('/emp/employees', { params: { eid: id } });
}
