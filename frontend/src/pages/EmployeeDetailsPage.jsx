import { useState } from 'react';
import { Link as RouterLink, useNavigate, useParams } from 'react-router-dom';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Chip from '@mui/material/Chip';
import Divider from '@mui/material/Divider';
import Link from '@mui/material/Link';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import EmployeeAvatar from '../components/EmployeeAvatar';
import ConfirmDialog from '../components/ConfirmDialog';
import { ErrorState, LoadingState } from '../components/StatusViews';
import { useDeleteEmployee, useEmployee } from '../hooks/useEmployees';
import { useToast } from '../context/ToastContext';
import {
  formatDate, formatDateTime, formatSalary, fullName,
} from '../utils/format';
import { getErrorMessage } from '../utils/errors';

export function employeeLoadErrorTitle(error) {
  const status = error?.response?.status;
  if (status === 403) return 'You do not have access to this employee';
  if (status === 404 || status === 400) return 'Employee not found';
  return 'Could not load this employee';
}

function DetailRow({ label, children }) {
  return (
    <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '180px 1fr' }, gap: { xs: 0.25, sm: 2 }, py: 1.25 }}>
      <Typography component="dt" variant="body2" color="text.secondary">{label}</Typography>
      <Typography component="dd" sx={{ m: 0, fontWeight: 500, wordBreak: 'break-word' }}>{children}</Typography>
    </Box>
  );
}

export default function EmployeeDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const { data: employee, isLoading, isError, error, refetch } = useEmployee(id);
  const deleteMutation = useDeleteEmployee();
  const [confirmOpen, setConfirmOpen] = useState(false);

  const back = (
    <Button component={RouterLink} to="/employees" startIcon={<ArrowBackIcon />} sx={{ alignSelf: 'flex-start' }}>
      Back to employees
    </Button>
  );

  if (isLoading) return <LoadingState label="Loading employee…" />;
  if (isError) {
    const status = error?.response?.status;
    return (
      <Stack spacing={2}>
        {back}
        <ErrorState
          title={employeeLoadErrorTitle(error)}
          message={status === 403 || status === 404 || status === 400
            ? 'It may have been deleted, or it belongs to another user.'
            : getErrorMessage(error)}
          onRetry={status >= 500 || !status ? () => refetch() : undefined}
        />
      </Stack>
    );
  }

  const name = fullName(employee);

  const handleDelete = () => {
    deleteMutation.mutate(employee.employee_id, {
      onSuccess: () => {
        toast.success(`${name} was deleted.`);
        navigate('/employees', { replace: true });
      },
      onError: (err) => {
        setConfirmOpen(false);
        toast.error(getErrorMessage(err, 'Could not delete the employee.'));
      },
    });
  };

  return (
    <Stack spacing={2} sx={{ maxWidth: 900, mx: 'auto' }}>
      {back}
      <Card>
        <CardContent sx={{ p: { xs: 2.5, sm: 4 } }}>
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={3} alignItems={{ xs: 'flex-start', sm: 'center' }}>
            <EmployeeAvatar path={employee.profile_picture} name={name} size={140} />
            <Box sx={{ flex: 1 }}>
              <Typography variant="h4" component="h1">{name}</Typography>
              <Typography variant="h6" color="text.secondary" sx={{ fontWeight: 500 }}>{employee.position}</Typography>
              <Chip label={employee.department} color="primary" variant="outlined" size="small" sx={{ mt: 1 }} />
            </Box>
            <Stack direction={{ xs: 'row', sm: 'column' }} spacing={1}>
              <Button component={RouterLink} to={`/employees/${employee.employee_id}/edit`} variant="contained" startIcon={<EditOutlinedIcon />}>
                Update
              </Button>
              <Button color="error" variant="outlined" startIcon={<DeleteOutlineIcon />} onClick={() => setConfirmOpen(true)}>
                Delete
              </Button>
            </Stack>
          </Stack>

          <Divider sx={{ my: 3 }} />

          <Box component="dl" sx={{ m: 0 }}>
            <DetailRow label="First name">{employee.first_name}</DetailRow>
            <DetailRow label="Last name">{employee.last_name}</DetailRow>
            <DetailRow label="Email"><Link href={`mailto:${employee.email}`}>{employee.email}</Link></DetailRow>
            <DetailRow label="Position">{employee.position}</DetailRow>
            <DetailRow label="Department">{employee.department}</DetailRow>
            <DetailRow label="Salary">{formatSalary(employee.salary)} / year</DetailRow>
            <DetailRow label="Date of joining">{formatDate(employee.date_of_joining)}</DetailRow>
            <DetailRow label="Profile picture">{employee.profile_picture ? 'Uploaded' : 'Not provided (placeholder shown)'}</DetailRow>
            <DetailRow label="Record created">{formatDateTime(employee.created_at)}</DetailRow>
            <DetailRow label="Last updated">{formatDateTime(employee.updated_at)}</DetailRow>
          </Box>
        </CardContent>
      </Card>

      <ConfirmDialog
        open={confirmOpen}
        title="Delete employee?"
        message={`Delete ${name}? This cannot be undone.`}
        loading={deleteMutation.isPending}
        onConfirm={handleDelete}
        onClose={() => setConfirmOpen(false)}
      />
    </Stack>
  );
}
