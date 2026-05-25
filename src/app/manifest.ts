
import { MetadataRoute } from 'next'

export const dynamic = "force-static";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Money & Travel',
    short_name: 'M&T',
    description: 'Умный совместный учет расходов для путешественников. Делите чеки легко!',
    start_url: '/',
    display: 'standalone',
    background_color: '#F8FAFC',
    theme_color: '#4F46E5',
    orientation: 'portrait',
    categories: ['travel', 'finance'],
    icons: [
      {
        src: 'https://placehold.co/192x192/4F46E5/white?text=MT',
        sizes: '192x192',
        type: 'image/png',
        purpose: 'maskable',
      },
      {
        src: 'https://placehold.co/512x512/4F46E5/white?text=MT',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'any',
      },
    ],
    screenshots: [
      {
        src: 'https://picsum.photos/seed/screenshot1/1200/800',
        sizes: '1200x800',
        type: 'image/png',
      }
    ]
  }
}
