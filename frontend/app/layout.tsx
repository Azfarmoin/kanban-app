import type { Metadata, Viewport } from 'next'
import type { ReactNode } from 'react'
import { Inter, Instrument_Serif } from 'next/font/google'
import { AuthProvider } from '@/components/AuthProvider'
import './globals.css'

const inter = Inter({ subsets: ['latin'], variable: '--font-inter', display: 'swap' })
const serif = Instrument_Serif({ subsets: ['latin'], weight: '400', style: ['normal', 'italic'], variable: '--font-serif', display: 'swap' })

export const metadata: Metadata = { title: 'Fieldwork - Kanban' }
export const viewport: Viewport = { width: 'device-width', initialScale: 1, viewportFit: 'cover' }

// Sets the theme before first paint to avoid a flash.
const themeScript = `document.documentElement.dataset.theme=matchMedia('(prefers-color-scheme:dark)').matches?'dark':'light'`

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} ${serif.variable}`} suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: themeScript }} /></head>
      <body><AuthProvider>{children}</AuthProvider></body>
    </html>
  )
}
