import { ConfigService } from '@nestjs/config';
import { CorreoRecuperacionService } from './correo-recuperacion.service.js';

describe('CorreoRecuperacionService', () => {
  it('no intenta enviar cuando el correo no está configurado', async () => {
    const servicio = new CorreoRecuperacionService(new ConfigService({ MAIL_ENABLED: 'false' }));
    expect(servicio.estaConfigurado()).toBe(false);
    await expect(servicio.enviarCodigo('persona@example.com', 'codigo')).resolves.toBe(false);
  });
});
