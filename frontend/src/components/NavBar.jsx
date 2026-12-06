import { NavLink, Link as RouterLink } from 'react-router-dom';
import AppBar from '@mui/material/AppBar';
import Toolbar from '@mui/material/Toolbar';
import Typography from '@mui/material/Typography';
import Button from '@mui/material/Button';
import IconButton from '@mui/material/IconButton';
import Tooltip from '@mui/material/Tooltip';
import Box from '@mui/material/Box';
import Chip from '@mui/material/Chip';
import Container from '@mui/material/Container';
import BadgeOutlinedIcon from '@mui/icons-material/BadgeOutlined';
import PersonAddAlt1Icon from '@mui/icons-material/PersonAddAlt1';
import PeopleAltOutlinedIcon from '@mui/icons-material/PeopleAltOutlined';
import LogoutIcon from '@mui/icons-material/Logout';
import AccountCircleOutlinedIcon from '@mui/icons-material/AccountCircleOutlined';
import { useAuth } from '../context/AuthContext';

const navButtonSx = {
  color: 'inherit',
  opacity: 0.85,
  '&.active': { opacity: 1, backgroundColor: 'rgba(255,255,255,0.14)' },
};

export default function NavBar() {
  const { isAuthenticated, user, logout } = useAuth();

  return (
    <AppBar position="sticky" color="primary" elevation={0}>
      <Container maxWidth="lg" disableGutters>
        <Toolbar sx={{ gap: 1 }}>
          <Box
            component={RouterLink}
            to={isAuthenticated ? '/employees' : '/login'}
            sx={{ display: 'flex', alignItems: 'center', gap: 1, color: 'inherit', textDecoration: 'none', mr: 'auto' }}
          >
            <BadgeOutlinedIcon aria-hidden="true" />
            <Typography variant="h6" component="span" noWrap sx={{ fontWeight: 700, fontSize: { xs: '1.05rem', sm: '1.25rem' } }}>
              Employee Manager
            </Typography>
          </Box>

          {isAuthenticated ? (
            <>
              <Button component={NavLink} to="/employees" end startIcon={<PeopleAltOutlinedIcon />} sx={{ ...navButtonSx, display: { xs: 'none', sm: 'inline-flex' } }}>
                Employees
              </Button>
              <Button component={NavLink} to="/employees/add" startIcon={<PersonAddAlt1Icon />} sx={{ ...navButtonSx, display: { xs: 'none', sm: 'inline-flex' } }}>
                Add Employee
              </Button>
              <Tooltip title="Add employee">
                <IconButton component={NavLink} to="/employees/add" color="inherit" aria-label="Add employee" sx={{ display: { xs: 'inline-flex', sm: 'none' } }}>
                  <PersonAddAlt1Icon />
                </IconButton>
              </Tooltip>
              {user?.username && (
                <Chip
                  icon={<AccountCircleOutlinedIcon />}
                  label={user.username}
                  size="small"
                  sx={{ display: { xs: 'none', md: 'inline-flex' }, color: 'inherit', bgcolor: 'rgba(255,255,255,0.12)', '& .MuiChip-icon': { color: 'inherit' } }}
                />
              )}
              <Button
                onClick={logout}
                variant="outlined"
                color="inherit"
                aria-label="Logout"
                startIcon={<LogoutIcon />}
                sx={{
                  borderColor: 'rgba(255,255,255,0.5)',
                  ml: 0.5,
                  minWidth: 0,
                  '& .MuiButton-startIcon': { mr: { xs: 0, sm: 1 } },
                }}
              >
                <Box component="span" sx={{ display: { xs: 'none', sm: 'inline' } }}>Logout</Box>
              </Button>
            </>
          ) : (
            <>
              <Button component={NavLink} to="/login" sx={navButtonSx}>Login</Button>
              <Button component={NavLink} to="/signup" variant="contained" color="secondary">Sign up</Button>
            </>
          )}
        </Toolbar>
      </Container>
    </AppBar>
  );
}
