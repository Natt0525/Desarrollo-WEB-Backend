import { describe, expect, it } from 'vitest';
import type { Celular } from '../celulares/celular.entity.js';
import type { Pantalla } from '../pantallas/pantalla.entity.js';
import { presentarCelularPublico, presentarPantallaPublica } from './catalogo-publico.service.js';

describe('presentación segura del catálogo público', () => {
  it('excluye IMEI, costo, notas y fotos privadas de un celular', () => {
    const respuesta = presentarCelularPublico({
      codigo: 'ZT-0001', marca: 'Samsung', modelo: 'S22', almacenamiento: '128 GB', ram: '8 GB',
      color: 'Negro', estadoEstetico: '9/10', bateria: 88, precio: 2350, estado: 'Disponible',
      garantia: '90 días', accesorios: 'Cable', imei: '358321123454821', costo: 1700,
      notas: 'dato privado', revisiones: [{ componente: 'Glass', resultado: 'Original' }],
      fotos: [
        { ruta: 'celulares/publica.jpg', posicion: 1, esPrivada: false },
        { ruta: 'celulares/interna.jpg', posicion: 2, esPrivada: true },
      ],
    } as Celular);
    expect(Object.keys(respuesta)).not.toContain('imei');
    expect(Object.keys(respuesta)).not.toContain('costo');
    expect(Object.keys(respuesta)).not.toContain('notas');
    expect(JSON.stringify(respuesta)).not.toContain('interna.jpg');
    expect(respuesta.fotos).toEqual([{ url: '/archivos/celulares/publica.jpg', posicion: 1 }]);
  });

  it('excluye proveedor, costo, ubicación, garantía y notas de una pantalla', () => {
    const respuesta = presentarPantallaPublica({
      codigo: 'PT-0001', marca: 'Apple', modelo: 'iPhone 12', tecnologia: 'AMOLED', tieneMarco: false,
      panelOriginal: true, calidad: 'Original reacondicionado', stock: 2, precio: 1250, costo: 800,
      proveedor: { nombre: 'Proveedor privado' }, ubicacion: 'Estante privado', garantia: 'Dato privado',
      notas: 'Nota privada', compatibilidades: [{ marca: 'Apple', modelo: 'iPhone 12', codigoModelo: 'A2172' }],
      fotos: [{ ruta: 'pantallas/publica.jpg', posicion: 1 }],
    } as Pantalla);
    for (const campo of ['proveedor', 'costo', 'ubicacion', 'garantia', 'notas']) {
      expect(Object.keys(respuesta)).not.toContain(campo);
    }
    expect(JSON.stringify(respuesta)).not.toContain('Proveedor privado');
  });
});
