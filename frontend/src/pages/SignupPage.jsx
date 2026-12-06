import { useState } from 'react';
import { Link as RouterLink, useNavigate } from 'react-router-dom';
import { useMutation } from '@tanstack/react-query';
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import TextField from '@mui/material/TextField';
import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';
import Alert from '@mui/material/Alert';
import Link from '@mui/material/Link';
import CircularProgress from '@mui/material/CircularProgress';
import PersonAddAltOutlinedIcon from '@mui/icons-material/PersonAddAltOutlined';
import { signupRequest } from '../api/auth';
import { useToast } from '../context/ToastContext';
import { PASSWORD_HINT, validateSignup } from '../utils/validation';
import { formatWait, getErrorMessage, getFieldErrors, getRetryAfterSeconds } from '../utils/errors';
import useCountdown from '../hooks/useCountdown';

const FIELDS = [
  { name: 'username', label: 'Username', autoComplete: 'username', help: '3-30 letters, numbers or underscores.' },
  { name: 'email', label: 'Email', type: 'email', autoComplete: 'email' },
  { name: 'password', label: 'Password', type: 'password', autoComplete: 'new-password', help: PASSWORD_HINT },
  { name: 'confirmPassword', label: 'Confirm password', type: 'password', autoComplete: 'new-password' },
];

export default function SignupPage() {
  const navigate = useNavigate();
  const toast = useToast();
  const [values, setValues] = useState({ username: '', email: '', password: '', confirmPassword: '' });
  const [errors, setErrors] = useState({});
  const [lockedUntil, setLockedUntil] = useState(null);
  const secondsLeft = useCountdown(lockedUntil);

  const mutation = useMutation({
    mutationFn: signupRequest,
    onSuccess: (data) => {
      toast.success('Account created. Please log in.');
      navigate('/login', {
        replace: true,
        state: { notice: 'Your account was created. You can log in now.', identifier: data.user?.username },
      });
    },
    onError: (error) => {
      setErrors(getFieldErrors(error));
      if (error.response?.status === 429) {
        setLockedUntil(Date.now() + (getRetryAfterSeconds(error) || 60) * 1000);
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
    const validation = validateSignup(values);
    setErrors(validation);
    if (Object.keys(validation).length) {
      document.getElementById(Object.keys(validation)[0])?.focus();
      return;
    }
    mutation.mutate({ username: values.username.trim(), email: values.email.trim(), password: values.password });
  };

  const status = mutation.error?.response?.status;
  const locked = secondsLeft > 0;
  let serverMessage = mutation.isError ? getErrorMessage(mutation.error) : '';
  if (status === 429) serverMessage = locked ? `Too many signup attempts. Please wait ${formatWait(secondsLeft)} and try again.` : '';

  return (
    <Box sx={{ display: 'flex', justifyContent: 'center', pt: { xs: 2, md: 4 } }}>
      <Card sx={{ width: '100%', maxWidth: 480 }}>
        <CardContent sx={{ p: { xs: 3, sm: 4 } }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 3 }}>
            <Box sx={{ bgcolor: 'secondary.main', color: '#fff', borderRadius: 2, p: 1, display: 'flex' }} aria-hidden="true">
              <PersonAddAltOutlinedIcon />
            </Box>
            <Box>
              <Typography variant="h5" component="h1">Create an account</Typography>
              <Typography variant="body2" color="text.secondary">Each account only sees its own employees.</Typography>
            </Box>
          </Box>

          {serverMessage && (
            <Alert severity={status === 429 ? 'warning' : 'error'} sx={{ mb: 2 }} role="alert">{serverMessage}</Alert>
          )}

          <Box component="form" noValidate onSubmit={handleSubmit} sx={{ display: 'grid', gap: 1.5 }}>
            {FIELDS.map((f, i) => (
              <TextField
                key={f.name}
                id={f.name}
                name={f.name}
                label={f.label}
                type={f.type || 'text'}
                value={values[f.name]}
                onChange={handleChange}
                error={Boolean(errors[f.name])}
                helperText={errors[f.name] || f.help || ' '}
                autoComplete={f.autoComplete}
                autoFocus={i === 0}
                required
                disabled={mutation.isPending}
              />
            ))}
            <Button
              type="submit"
              variant="contained"
              size="large"
              disabled={mutation.isPending || locked}
              startIcon={mutation.isPending ? <CircularProgress size={18} color="inherit" /> : null}
              sx={{ mt: 1 }}
            >
              {mutation.isPending ? 'Creating account…' : locked ? `Try again in ${secondsLeft}s` : 'Sign up'}
            </Button>
          </Box>

          <Typography variant="body2" sx={{ mt: 3, textAlign: 'center' }}>
            Already have an account?{' '}
            <Link component={RouterLink} to="/login">Log in</Link>
          </Typography>
        </CardContent>
      </Card>
    </Box>
  );
}
