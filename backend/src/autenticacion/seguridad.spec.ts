import { clasificarContrasena, derivarContrasena, tokensCoinciden, verificarContrasena } from './seguridad.js';

describe('seguridad de contraseñas', () => {
  it('clasifica contraseñas sin guardar el valor original', async () => {
    expect(clasificarContrasena('corta12345')).toBe('debil');
    expect(clasificarContrasena('TallerSeguro2026!')).toBe('fuerte');
    const hash = await derivarContrasena('TallerSeguro2026!');
    expect(hash).not.toContain('TallerSeguro2026!');
    await expect(verificarContrasena('TallerSeguro2026!', hash)).resolves.toBe(true);
    await expect(verificarContrasena('Incorrecta2026!', hash)).resolves.toBe(false);
  });

  it('compara secretos mediante hashes de longitud constante', () => {
    expect(tokensCoinciden('secreto-configuracion', 'secreto-configuracion')).toBe(true);
    expect(tokensCoinciden('secreto-configuracion', 'otro-secreto')).toBe(false);
  });
});
