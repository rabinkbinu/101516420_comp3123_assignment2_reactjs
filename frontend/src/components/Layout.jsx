import { Outlet } from 'react-router-dom';
import Box from '@mui/material/Box';
import Container from '@mui/material/Container';
import Typography from '@mui/material/Typography';
import NavBar from './NavBar';

export default function Layout() {
  return (
    <Box sx={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      {/* Keyboard users can jump straight to the page content */}
      <Box
        component="a"
        href="#main-content"
        sx={{
          position: 'absolute', left: -9999, top: 8, zIndex: 2000, bgcolor: 'background.paper', p: 1, borderRadius: 1,
          '&:focus': { left: 8 },
        }}
      >
        Skip to main content
      </Box>
      <NavBar />
      <Container component="main" id="main-content" maxWidth="lg" sx={{ flex: 1, py: { xs: 3, md: 4 } }}>
        <Outlet />
      </Container>
      <Box component="footer" sx={{ py: 2, textAlign: 'center' }}>
        <Typography variant="caption" color="text.secondary">
          COMP 3123 · Assignment 2 · MERN Employee Manager
        </Typography>
      </Box>
    </Box>
  );
}
