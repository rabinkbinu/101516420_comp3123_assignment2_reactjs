/**
 * Employee list + search.
 * Search calls the backend search API (GET /emp/employees/search) with a
 * debounced department/position query; it never filters in the browser.
 */
import { useState } from 'react';
import { Link as RouterLink, useNavigate } from 'react-router-dom';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Chip from '@mui/material/Chip';
import IconButton from '@mui/material/IconButton';
import InputAdornment from '@mui/material/InputAdornment';
import LinearProgress from '@mui/material/LinearProgress';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import TextField from '@mui/material/TextField';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import AddIcon from '@mui/icons-material/Add';
import SearchIcon from '@mui/icons-material/Search';
import ClearIcon from '@mui/icons-material/Clear';
import VisibilityOutlinedIcon from '@mui/icons-material/VisibilityOutlined';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import GroupsOutlinedIcon from '@mui/icons-material/GroupsOutlined';
import SearchOffIcon from '@mui/icons-material/SearchOff';
import EmployeeAvatar from '../components/EmployeeAvatar';
import ConfirmDialog from '../components/ConfirmDialog';
import { EmptyState, ErrorState, LoadingState } from '../components/StatusViews';
import { useDeleteEmployee, useEmployeeList } from '../hooks/useEmployees';
import useDebounce from '../hooks/useDebounce';
import { useToast } from '../context/ToastContext';
import { formatShortDate, formatSalary, fullName } from '../utils/format';
import { getErrorMessage } from '../utils/errors';

export default function EmployeeListPage() {
  const navigate = useNavigate();
  const toast = useToast();
  const [search, setSearch] = useState({ department: '', position: '' });
  const debounced = useDebounce(search, 400);
  const isSearching = Boolean(debounced.department.trim() || debounced.position.trim());
  const hasInput = Boolean(search.department || search.position);

  const {
    data: employees = [], isLoading, isError, error, refetch, isFetching,
  } = useEmployeeList(debounced);
  const deleteMutation = useDeleteEmployee();
  const [toDelete, setToDelete] = useState(null);

  const handleSearchChange = (e) => setSearch((s) => ({ ...s, [e.target.name]: e.target.value }));
  const clearSearch = () => setSearch({ department: '', position: '' });

  const confirmDelete = () => {
    const employee = toDelete;
    deleteMutation.mutate(employee.employee_id, {
      onSuccess: () => toast.success(`${fullName(employee)} was deleted.`),
      onError: (err) => toast.error(getErrorMessage(err, 'Could not delete the employee.')),
      onSettled: () => setToDelete(null),
    });
  };

  const searchSummary = [
    debounced.department.trim() && `department contains “${debounced.department.trim()}”`,
    debounced.position.trim() && `position contains “${debounced.position.trim()}”`,
  ].filter(Boolean).join(' and ');

  return (
    <Stack spacing={3}>
      <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" alignItems={{ xs: 'flex-start', sm: 'center' }} spacing={2}>
        <Box>
          <Typography variant="h4" component="h1">Employees</Typography>
          <Typography color="text.secondary">View, search and manage the employees you own.</Typography>
        </Box>
        <Button component={RouterLink} to="/employees/add" variant="contained" startIcon={<AddIcon />} size="large">
          Add Employee
        </Button>
      </Stack>

      {/* Search controls */}
      <Card>
        <CardContent component="form" role="search" aria-label="Search employees" onSubmit={(e) => e.preventDefault()} sx={{ p: { xs: 2, sm: 2.5 }, '&:last-child': { pb: { xs: 2, sm: 2.5 } } }}>
          <Stack direction={{ xs: 'column', md: 'row' }} spacing={2} alignItems={{ md: 'center' }}>
            {[
              { name: 'department', label: 'Search by department', placeholder: 'e.g. Engineering' },
              { name: 'position', label: 'Search by position', placeholder: 'e.g. Developer' },
            ].map((f) => (
              <TextField
                key={f.name}
                id={`search-${f.name}`}
                name={f.name}
                label={f.label}
                placeholder={f.placeholder}
                value={search[f.name]}
                onChange={handleSearchChange}
                size="small"
                slotProps={{
                  htmlInput: { maxLength: 100 },
                  input: { startAdornment: <InputAdornment position="start"><SearchIcon fontSize="small" /></InputAdornment> },
                }}
              />
            ))}
            <Button
              onClick={clearSearch}
              disabled={!hasInput}
              startIcon={<ClearIcon />}
              variant="outlined"
              sx={{ flexShrink: 0, minWidth: 140 }}
            >
              Clear search
            </Button>
          </Stack>
          {isSearching && !isLoading && !isError && (
            <Stack direction="row" spacing={1} alignItems="center" sx={{ mt: 2 }} flexWrap="wrap" useFlexGap>
              <Chip size="small" color="primary" variant="outlined" label={`${employees.length} result${employees.length === 1 ? '' : 's'}`} />
              <Typography variant="body2" color="text.secondary" aria-live="polite">
                Search results where {searchSummary}
              </Typography>
            </Stack>
          )}
        </CardContent>
      </Card>

      {/* Results */}
      {isLoading && <LoadingState label="Loading employees…" />}

      {isError && (
        <ErrorState title="Could not load employees" message={getErrorMessage(error)} onRetry={() => refetch()} />
      )}

      {!isLoading && !isError && employees.length === 0 && (
        <Card>
          {isSearching ? (
            <EmptyState
              icon={<SearchOffIcon />}
              title="No matching employees"
              description="No employees match your search. Try a different department or position."
              action={<Button onClick={clearSearch} startIcon={<ClearIcon />}>Clear search</Button>}
            />
          ) : (
            <EmptyState
              icon={<GroupsOutlinedIcon />}
              title="No employees yet"
              description="Add your first employee to start building your team list."
              action={<Button component={RouterLink} to="/employees/add" variant="contained" startIcon={<AddIcon />}>Add Employee</Button>}
            />
          )}
        </Card>
      )}

      {!isLoading && !isError && employees.length > 0 && (
        <TableContainer component={Paper} variant="outlined">
          {isFetching && <LinearProgress aria-label="Updating results" />}
          <Table aria-label={isSearching ? 'Employee search results' : 'Employee list'}>
            <TableHead>
              <TableRow>
                <TableCell sx={{ width: { xs: 56, sm: 72 }, px: { xs: 1, sm: 2 } }}>Photo</TableCell>
                <TableCell sx={{ px: { xs: 1, sm: 2 } }}>Name</TableCell>
                <TableCell sx={{ display: { xs: 'none', sm: 'table-cell' } }}>Position</TableCell>
                <TableCell sx={{ display: { xs: 'none', sm: 'table-cell' } }}>Department</TableCell>
                <TableCell sx={{ display: { xs: 'none', md: 'table-cell' } }}>Joined</TableCell>
                <TableCell sx={{ display: { xs: 'none', md: 'table-cell' } }} align="right">Salary</TableCell>
                <TableCell align="right">Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {employees.map((emp) => {
                const name = fullName(emp);
                return (
                  <TableRow key={emp.employee_id} hover>
                    <TableCell sx={{ px: { xs: 1, sm: 2 } }}>
                      <EmployeeAvatar path={emp.profile_picture} name={name} size={44} />
                    </TableCell>
                    <TableCell sx={{ px: { xs: 1, sm: 2 } }}>
                      <Typography sx={{ fontWeight: 600 }}>{name}</Typography>
                      <Typography variant="body2" color="text.secondary" sx={{ overflowWrap: 'anywhere' }}>{emp.email}</Typography>
                      {/* On phones, position and department move under the name */}
                      <Typography variant="body2" sx={{ display: { xs: 'block', sm: 'none' }, mt: 0.5 }}>
                        {emp.position} · {emp.department}
                      </Typography>
                    </TableCell>
                    <TableCell sx={{ display: { xs: 'none', sm: 'table-cell' } }}>{emp.position}</TableCell>
                    <TableCell sx={{ display: { xs: 'none', sm: 'table-cell' } }}>
                      <Chip label={emp.department} size="small" />
                    </TableCell>
                    <TableCell sx={{ display: { xs: 'none', md: 'table-cell' }, whiteSpace: 'nowrap' }}>
                      {formatShortDate(emp.date_of_joining)}
                    </TableCell>
                    <TableCell sx={{ display: { xs: 'none', md: 'table-cell' }, whiteSpace: 'nowrap' }} align="right">
                      {formatSalary(emp.salary)}
                    </TableCell>
                    <TableCell align="right" sx={{ px: { xs: 0.5, sm: 2 } }}>
                      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={0} justifyContent="flex-end" alignItems="flex-end">
                        <Tooltip title="View details">
                          <IconButton aria-label={`View ${name}`} onClick={() => navigate(`/employees/${emp.employee_id}`)}>
                            <VisibilityOutlinedIcon />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title="Update">
                          <IconButton aria-label={`Update ${name}`} color="primary" onClick={() => navigate(`/employees/${emp.employee_id}/edit`)}>
                            <EditOutlinedIcon />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title="Delete">
                          <IconButton aria-label={`Delete ${name}`} color="error" onClick={() => setToDelete(emp)}>
                            <DeleteOutlineIcon />
                          </IconButton>
                        </Tooltip>
                      </Stack>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </TableContainer>
      )}

      <ConfirmDialog
        open={Boolean(toDelete)}
        title="Delete employee?"
        message={toDelete ? `Delete ${fullName(toDelete)} (${toDelete.position})? This cannot be undone.` : ''}
        loading={deleteMutation.isPending}
        onConfirm={confirmDelete}
        onClose={() => setToDelete(null)}
      />
    </Stack>
  );
}
