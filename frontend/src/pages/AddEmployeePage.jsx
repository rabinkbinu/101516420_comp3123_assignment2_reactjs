import { useMemo } from 'react';
import { Link as RouterLink, useNavigate } from 'react-router-dom';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import Alert from '@mui/material/Alert';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import EmployeeForm from '../components/EmployeeForm';
import { useCreateEmployee } from '../hooks/useEmployees';
import { useToast } from '../context/ToastContext';
import { getErrorMessage, getFieldErrors } from '../utils/errors';

export default function AddEmployeePage() {
  const navigate = useNavigate();
  const toast = useToast();
  const mutation = useCreateEmployee();
  const serverErrors = useMemo(() => getFieldErrors(mutation.error), [mutation.error]);

  const handleSubmit = (formData) => {
    mutation.mutate(formData, {
      onSuccess: (data) => {
        toast.success(`${data.employee.first_name} ${data.employee.last_name} was added.`);
        navigate('/employees');
      },
      onError: (error) => toast.error(getErrorMessage(error, 'Could not add the employee.')),
    });
  };

  return (
    <Box sx={{ maxWidth: 820, mx: 'auto' }}>
      <Stack spacing={1} sx={{ mb: 3 }}>
        <Button component={RouterLink} to="/employees" startIcon={<ArrowBackIcon />} sx={{ alignSelf: 'flex-start' }}>
          Back to employees
        </Button>
        <Typography variant="h4" component="h1">Add employee</Typography>
        <Typography color="text.secondary">All fields are required. A profile picture is optional.</Typography>
      </Stack>
      {mutation.isError && (
        <Alert severity="error" sx={{ mb: 2 }}>{getErrorMessage(mutation.error, 'Could not add the employee.')}</Alert>
      )}
      <EmployeeForm
        mode="create"
        submitLabel="Add employee"
        submitting={mutation.isPending}
        serverErrors={serverErrors}
        onSubmit={handleSubmit}
        onCancel={() => navigate('/employees')}
      />
    </Box>
  );
}
