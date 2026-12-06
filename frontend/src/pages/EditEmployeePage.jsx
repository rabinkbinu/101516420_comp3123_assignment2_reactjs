import { useMemo } from 'react';
import { Link as RouterLink, useNavigate, useParams } from 'react-router-dom';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import Alert from '@mui/material/Alert';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import EmployeeForm from '../components/EmployeeForm';
import { ErrorState, LoadingState } from '../components/StatusViews';
import { useEmployee, useUpdateEmployee } from '../hooks/useEmployees';
import { useToast } from '../context/ToastContext';
import { fullName, toInputDate } from '../utils/format';
import { getErrorMessage, getFieldErrors } from '../utils/errors';
import { employeeLoadErrorTitle } from './EmployeeDetailsPage';

export default function EditEmployeePage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const { data: employee, isLoading, isError, error, refetch } = useEmployee(id);
  const mutation = useUpdateEmployee(id);
  const serverErrors = useMemo(() => getFieldErrors(mutation.error), [mutation.error]);

  const initialValues = useMemo(() => (employee ? {
    first_name: employee.first_name,
    last_name: employee.last_name,
    email: employee.email,
    position: employee.position,
    department: employee.department,
    salary: String(employee.salary),
    date_of_joining: toInputDate(employee.date_of_joining),
  } : null), [employee]);

  const back = (
    <Button component={RouterLink} to={`/employees/${id}`} startIcon={<ArrowBackIcon />} sx={{ alignSelf: 'flex-start' }}>
      Back to details
    </Button>
  );

  if (isLoading) return <LoadingState label="Loading employee…" />;
  if (isError) {
    const status = error?.response?.status;
    return (
      <Stack spacing={2}>
        <Button component={RouterLink} to="/employees" startIcon={<ArrowBackIcon />} sx={{ alignSelf: 'flex-start' }}>
          Back to employees
        </Button>
        <ErrorState
          title={employeeLoadErrorTitle(error)}
          message={status === 403 || status === 404 || status === 400
            ? 'You can only edit employees that belong to your account.'
            : getErrorMessage(error)}
          onRetry={status >= 500 || !status ? () => refetch() : undefined}
        />
      </Stack>
    );
  }

  const handleSubmit = (formData) => {
    mutation.mutate(formData, {
      onSuccess: (data) => {
        toast.success(`${fullName(data.employee)} was updated.`);
        navigate(`/employees/${id}`);
      },
      onError: (err) => toast.error(getErrorMessage(err, 'Could not update the employee.')),
    });
  };

  return (
    <Box sx={{ maxWidth: 820, mx: 'auto' }}>
      <Stack spacing={1} sx={{ mb: 3 }}>
        {back}
        <Typography variant="h4" component="h1">Update {fullName(employee)}</Typography>
        <Typography color="text.secondary">Change any details, or replace the profile picture.</Typography>
      </Stack>
      {mutation.isError && (
        <Alert severity="error" sx={{ mb: 2 }}>{getErrorMessage(mutation.error, 'Could not update the employee.')}</Alert>
      )}
      <EmployeeForm
        key={employee.employee_id}
        mode="edit"
        initialValues={initialValues}
        existingPicture={employee.profile_picture}
        submitLabel="Save changes"
        submitting={mutation.isPending}
        serverErrors={serverErrors}
        onSubmit={handleSubmit}
        onCancel={() => navigate(`/employees/${id}`)}
      />
    </Box>
  );
}
