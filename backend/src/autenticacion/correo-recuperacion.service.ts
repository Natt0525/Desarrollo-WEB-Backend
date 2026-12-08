import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import nodemailer, { type Transporter } from 'nodemailer';

@Injectable()
export class CorreoRecuperacionService {
  private readonly logger = new Logger(CorreoRecuperacionService.name);
  private readonly transportador: Transporter | null;
  private readonly remitente: string;

  constructor(private readonly config: ConfigService) {
    const habilitado = config.get<string>('MAIL_ENABLED', 'false') === 'true';
    const usuario = config.get<string>('MAIL_USER', '');
    const contrasena = config.get<string>('MAIL_PASSWORD', '');
    this.remitente = config.get<string>('MAIL_FROM', '') || usuario;
    this.transportador = habilitado && usuario && contrasena
      ? nodemailer.createTransport({
          host: config.get<string>('MAIL_HOST', 'smtp.gmail.com'),
          port: config.get<number>('MAIL_PORT', 465),
          secure: config.get<string>('MAIL_SECURE', 'true') === 'true',
          auth: { user: usuario, pass: contrasena },
        })
      : null;
  }

  estaConfigurado() {
    return Boolean(this.transportador && this.remitente);
  }

  async enviarCodigo(destinatario: string, codigo: string) {
    if (!this.transportador || !this.remitente) return false;
    await this.transportador.sendMail({
      from: `ZION TECH <${this.remitente}>`,
      to: destinatario,
      subject: 'Código para recuperar tu cuenta de ZION TECH',
      text: `Recibimos una solicitud para recuperar tu cuenta de ZION TECH.\n\nCódigo: ${codigo}\n\nVence en 15 minutos y solo puede utilizarse una vez. Si no solicitaste este cambio, ignora este mensaje.`,
      html: `<div style="font-family:Arial,sans-serif;max-width:560px;margin:auto;color:#171b24"><div style="background:#111827;color:#fff;padding:24px"><strong style="font-size:22px">ZION TECH</strong><div style="color:#b9c7e8;margin-top:6px">Recuperación de cuenta</div></div><div style="padding:28px;border:1px solid #d9dee6"><p>Recibimos una solicitud para recuperar tu cuenta.</p><p style="margin:24px 0 8px;color:#596477;font-size:12px">CÓDIGO DE RECUPERACIÓN</p><div style="padding:16px;background:#eef2ff;border-left:4px solid #2447b8;font-family:monospace;font-size:18px;overflow-wrap:anywhere">${codigo}</div><p style="margin-top:24px">Este código vence en <strong>15 minutos</strong> y solo puede utilizarse una vez.</p><p style="color:#697386;font-size:13px">Si no solicitaste este cambio, ignora el mensaje. Tu contraseña actual seguirá funcionando.</p></div></div>`,
    });
    this.logger.log(`Código de recuperación enviado a ${this.ocultarCorreo(destinatario)}.`);
    return true;
  }

  private ocultarCorreo(correo: string) {
    const [nombre, dominio] = correo.split('@');
    return `${nombre.slice(0, 2)}***@${dominio}`;
  }
}
