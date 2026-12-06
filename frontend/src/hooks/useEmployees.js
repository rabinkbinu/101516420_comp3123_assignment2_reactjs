/**
 * TanStack Query hooks for employee data.
 * Query keys: ['employees', 'list'], ['employees', 'search', {...}], ['employees', 'detail', id]
 */
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  createEmployee, deleteEmployee, fetchEmployee, fetchEmployees, searchEmployees, updateEmployee,
} from '../api/employees';

export function useEmployeeList({ department = '', position = '' } = {}) {
  const dep = department.trim();
  const pos = position.trim();
  const isSearch = Boolean(dep || pos);
  return useQuery({
    queryKey: isSearch ? ['employees', 'search', { department: dep, position: pos }] : ['employees', 'list'],
    queryFn: () => (isSearch ? searchEmployees({ department: dep, position: pos }) : fetchEmployees()),
    placeholderData: keepPreviousData,
  });
}

export function useEmployee(id) {
  return useQuery({
    queryKey: ['employees', 'detail', id],
    queryFn: () => fetchEmployee(id),
    enabled: Boolean(id),
  });
}

export function useCreateEmployee() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createEmployee,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['employees'] }),
  });
}

export function useUpdateEmployee(id) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (formData) => updateEmployee(id, formData),
    onSuccess: (data) => {
      queryClient.setQueryData(['employees', 'detail', id], data.employee);
      queryClient.invalidateQueries({ queryKey: ['employees'] });
    },
  });
}

export function useDeleteEmployee() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deleteEmployee,
    onSettled: (_data, _error, id) => {
      queryClient.removeQueries({ queryKey: ['employees', 'detail', id] });
      queryClient.invalidateQueries({ queryKey: ['employees'] });
    },
  });
}
