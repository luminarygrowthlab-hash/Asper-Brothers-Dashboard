import { SxProps, Theme } from '@mui/material'

export const buttonStyles: SxProps<Theme> = {
  display: 'flex',
  flexDirection: 'row',
  justifyContent: 'center',
  alignItems: 'center',
  padding: '8px 22px',
  width: { xs: '100%', md: '428px' },
  maxWidth: '428px',
  height: '42px',
  backgroundColor: '#30A9FF',
  borderRadius: '120px',
  fontFamily: 'Roboto, sans-serif',
  fontStyle: 'normal',
  fontWeight: 700,
  fontSize: '14px',
  lineHeight: '26px',
  letterSpacing: '0.46px',
  color: '#FFFFFF',
  textTransform: 'none',
  '&:hover': {
    backgroundColor: '#36A9E1',
  },
  '&:disabled': {
    opacity: 0.5,
  },
}

