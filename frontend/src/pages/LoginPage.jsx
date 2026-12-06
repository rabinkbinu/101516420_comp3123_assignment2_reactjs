import { useState } from 'react';
import { Link as RouterLink, useLocation, useNavigate } from 'react-router-dom';
import { useMutation } from '@tanstack/react-query';
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import TextField from '@mui/material/TextField';
import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';
import Alert from '@mui/material/Alert';
import Link from '@mui/material/Link';
import IconButton from '@mui/material/IconButton';
import InputAdornment from '@mui/material/InputAdornment';
import CircularProgress from '@mui/material/CircularProgress';
import Visibility from '@mui/icons-material/Visibility';
import VisibilityOff from '@mui/icons-material/VisibilityOff';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import { loginRequest } from '../api/auth';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { validateLogin } from '../utils/validation';
import { formatWait, getErrorMessage, getFieldErrors, getRetryAfterSeconds } from '../utils/errors';
import useCountdown from '../hooks/useCountdown';

export default function LoginPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const { login } = useAuth();
  const toast = useToast();

  const [values, setValues] = useState({ identifier: location.state?.identifier || '', password: '' });
  const [errors, setErrors] = useState({});
  const [showPassword, setShowPassword] = useState(false);
  const [lockedUntil, setLockedUntil] = useState(null);
  const secondsLeft = useCountdown(lockedUntil);
  const notice = location.state?.notice;

  const mutation = useMutation({
    mutationFn: loginRequest,
    onSuccess: (data) => {
      login(data.token, data.user);
      toast.success(`Welcome back, ${data.user.username}!`);
      navigate('/employees', { replace: true });
    },
    onError: (error) => {
      setErrors(getFieldErrors(error));
      if (error.response?.status === 429) {
        const wait = getRetryAfterSeconds(error) || 60;
        setLockedUntil(Date.now() + wait * 1000);
      }
    },
  });

  const handleChange = (e) => {
    const { name, value } = e.target;
    setValues((v) => ({ ...v, [name]: value }));
    if (errors[name]) setErrors((er) => ({ ...er, [name]: undefined }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (mutation.isPending || secondsLeft > 0) return;
    const validation = validateLogin(values);
    setErrors(validation);
    if (Object.keys(validation).length) return;
    mutation.mutate(values);
  };

  const status = mutation.error?.response?.status;
  const locked = secondsLeft > 0;
  let serverMessage = mutation.isError ? getErrorMessage(mutation.error) : '';
  if (status === 429 && locked) serverMessage = `Too many login attempts. Please wait ${formatWait(secondsLeft)} before trying again.`;
  if (status === 429 && !locked) serverMessage = '';

  return (
    <Box sx={{ display: 'flex', justifyContent: 'center', pt: { xs: 2, md: 6 } }}>
      <Card sx={{ width: '100%', maxWidth: 440 }}>
        <CardContent sx={{ p: { xs: 3, sm: 4 } }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 3 }}>
            <Box sx={{ bgcolor: 'primary.main', color: '#fff', borderRadius: 2, p: 1, display: 'flex' }} aria-hidden="true">
              <LockOutlinedIcon />
            </Box>
            <Box>
              <Typography variant="h5" component="h1">Log in</Typography>
              <Typography variant="body2" color="text.secondary">Manage your employees securely.</Typography>
            </Box>
          </Box>

          {notice && !mutation.isError && <Alert severity="info" sx={{ mb: 2 }}>{notice}</Alert>}
          {serverMessage && (
            <Alert severity={status === 429 ? 'warning' : 'error'} sx={{ mb: 2 }} role="alert">{serverMessage}</Alert>
          )}

          <Box component="form" noValidate onSubmit={handleSubmit} sx={{ display: 'grid', gap: 2 }}>
            <TextField
              id="identifier"
              name="identifier"
              label="Username or email"
              value={values.identifier}
              onChange={handleChange}
              error={Boolean(errors.identifier || errors.username || errors.email)}
              helperText={errors.identifier || errors.username || errors.email || ' '}
              autoComplete="username"
              autoFocus
              required
            />
            <TextField
              id="password"
              name="password"
              label="Password"
              type={showPassword ? 'text' : 'password'}
              value={values.password}
              onChange={handleChange}
              error={Boolean(errors.password)}
              helperText={errors.password || ' '}
              autoComplete="current-password"
              required
              slotProps={{
                input: {
                  endAdornment: (
                    <InputAdornment position="end">
                      <IconButton
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                        onClick={() => setShowPassword((s) => !s)}
                        edge="end"
                      >
                        {showPassword ? <VisibilityOff /> : <Visibility />}
                      </IconButton>
                    </InputAdornment>
                  ),
                },
              }}
            />
            <Button
              type="submit"
              variant="contained"
              size="large"
              disabled={mutation.isPending || locked}
              startIcon={mutation.isPending ? <CircularProgress size={18} color="inherit" /> : null}
            >
              {mutation.isPending ? 'Logging in…' : locked ? `Try again in ${secondsLeft}s` : 'Log in'}
            </Button>
          </Box>

          <Typography variant="body2" sx={{ mt: 3, textAlign: 'center' }}>
            No account yet?{' '}
            <Link component={RouterLink} to="/signup">Create one</Link>
          </Typography>
        </CardContent>
      </Card>
    </Box>
  );
}
