import { optimizedImageUrl } from './image-url';

describe('optimizedImageUrl', () => {
  const cloud = 'https://res.cloudinary.com/demo/image/upload/v1/ricoquiz/foto.png';

  it('agrega formato, calidad y ancho a las URLs de Cloudinary', () => {
    expect(optimizedImageUrl(cloud, 800)).toBe(
      'https://res.cloudinary.com/demo/image/upload/f_auto,q_auto,c_limit,w_800/v1/ricoquiz/foto.png',
    );
  });

  it('deja igual las URLs que no son de Cloudinary', () => {
    expect(optimizedImageUrl('blob:http://localhost/123', 800)).toBe('blob:http://localhost/123');
    expect(optimizedImageUrl('https://ejemplo.com/foto.png', 800)).toBe('https://ejemplo.com/foto.png');
  });

  it('sin ancho regresa la URL original', () => {
    expect(optimizedImageUrl(cloud, null)).toBe(cloud);
  });
});
