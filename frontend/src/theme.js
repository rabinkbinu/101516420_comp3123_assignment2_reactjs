import { createTheme } from '@mui/material/styles';

const theme = createTheme({
  palette: {
    primary: { main: '#2B4C7E', dark: '#1E3659', light: '#5C7BAA' },
    secondary: { main: '#E07A5F' },
    background: { default: '#F4F6FA', paper: '#FFFFFF' },
    text: { primary: '#1B2533', secondary: '#5A6678' },
    divider: '#E3E8F0',
  },
  shape: { borderRadius: 10 },
  typography: {
    fontFamily: '"Inter", "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
    h4: { fontWeight: 700, letterSpacing: '-0.02em' },
    h5: { fontWeight: 700, letterSpacing: '-0.01em' },
    h6: { fontWeight: 600 },
    button: { textTransform: 'none', fontWeight: 600 },
  },
  components: {
    MuiButton: { defaultProps: { disableElevation: true } },
    MuiCard: { defaultProps: { variant: 'outlined' } },
    MuiTextField: { defaultProps: { fullWidth: true } },
    MuiTableCell: {
      styleOverrides: {
        head: { fontWeight: 600, backgroundColor: '#F8FAFC', color: '#5A6678', whiteSpace: 'nowrap' },
      },
    },
    MuiAppBar: {
      styleOverrides: { root: { borderBottom: '1px solid rgba(255,255,255,0.08)' } },
    },
  },
});

export default theme;
