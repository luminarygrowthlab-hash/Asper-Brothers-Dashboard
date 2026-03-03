import type { Metadata } from 'next'
import { Inter, Roboto, Poppins } from 'next/font/google'
import { CssBaselineWrapper } from '@/components/CssBaselineWrapper'
import './globals.css'

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' })
const roboto = Roboto({ 
  weight: ['400', '700'],
  subsets: ['latin'],
  variable: '--font-roboto'
})
const poppins = Poppins({ 
  weight: ['400', '500', '700'],
  subsets: ['latin'],
  variable: '--font-poppins'
})

export const metadata: Metadata = {
  title: 'Wanda Water - Login',
  description: 'Login to your Wanda Water account',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" className={`${inter.variable} ${roboto.variable} ${poppins.variable}`}>
      <body>
        <CssBaselineWrapper>
          {children}
        </CssBaselineWrapper>
      </body>
    </html>
  )
}

