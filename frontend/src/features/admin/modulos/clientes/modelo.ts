export type Cliente = {
  id: string;
  direccion: string;
  nombre: string;
  telefono: string;
  modeloCelular: string;
  correo: string;
  activo: boolean;
  fechaRegistro: string;
};

export type DatosCliente = Pick<
  Cliente,
  "nombre" | "direccion" | "telefono" | "modeloCelular" | "correo"
>;
