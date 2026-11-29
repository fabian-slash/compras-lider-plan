import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Líder & Plan Sano · Liz y Fabián',
    short_name: 'Plan Sano',
    description:
      'Plan de alimentación saludable personalizado para Liz y Fabián + Calculadora en vivo Líder Express',
    start_url: '/',
    display: 'standalone',
    background_color: '#F7F3EB',
    theme_color: '#263D36',
    orientation: 'portrait-primary',
  };
}
