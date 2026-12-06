import { Link as RouterLink } from 'react-router-dom';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import TravelExploreIcon from '@mui/icons-material/TravelExplore';
import { EmptyState } from '../components/StatusViews';
import { useAuth } from '../context/AuthContext';

export default function NotFoundPage() {
  const { isAuthenticated } = useAuth();
  return (
    <Card sx={{ maxWidth: 560, mx: 'auto', mt: 4 }}>
      <EmptyState
        icon={<TravelExploreIcon />}
        title="404 · Page not found"
        description="The page you are looking for does not exist or has been moved."
        action={(
          <Button component={RouterLink} to={isAuthenticated ? '/employees' : '/login'} variant="contained">
            {isAuthenticated ? 'Go to employees' : 'Go to login'}
          </Button>
        )}
      />
    </Card>
  );
}
