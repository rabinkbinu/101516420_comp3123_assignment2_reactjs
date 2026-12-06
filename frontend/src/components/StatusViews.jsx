/** Reusable loading, error and empty states. */
import Box from '@mui/material/Box';
import CircularProgress from '@mui/material/CircularProgress';
import Typography from '@mui/material/Typography';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Inbox from '@mui/icons-material/InboxOutlined';

export function LoadingState({ label = 'Loading…' }) {
  return (
    <Box role="status" aria-live="polite" sx={{ py: 8, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2 }}>
      <CircularProgress aria-hidden="true" />
      <Typography color="text.secondary">{label}</Typography>
    </Box>
  );
}

export function ErrorState({ title = 'Something went wrong', message, onRetry, action }) {
  return (
    <Alert
      severity="error"
      sx={{ my: 2 }}
      action={(onRetry || action) && (
        <>
          {action}
          {onRetry && <Button color="inherit" size="small" onClick={onRetry}>Retry</Button>}
        </>
      )}
    >
      <Typography component="p" sx={{ fontWeight: 600 }}>{title}</Typography>
      {message && <Typography component="p" variant="body2">{message}</Typography>}
    </Alert>
  );
}

export function EmptyState({ icon, title, description, action }) {
  return (
    <Box sx={{ py: 8, px: 2, textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 1.5 }}>
      <Box sx={{ color: 'text.secondary', '& svg': { fontSize: 56 } }} aria-hidden="true">
        {icon || <Inbox />}
      </Box>
      <Typography variant="h6">{title}</Typography>
      {description && <Typography color="text.secondary" sx={{ maxWidth: 420 }}>{description}</Typography>}
      {action}
    </Box>
  );
}
