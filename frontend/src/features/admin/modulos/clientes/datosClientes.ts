import type { Cliente } from "./modelo";

export const modelosCelularReferencia = [
  "Samsung Galaxy A24",
  "Samsung Galaxy A54 5G",
  "Samsung Galaxy S22",
  "iPhone 11",
  "iPhone 12",
  "iPhone 13",
  "Xiaomi 12 Lite",
  "Redmi Note 10 Pro",
  "Redmi Note 11",
  "Motorola Moto G54",
  "Infinix Hot 30i",
  "Tecno Spark 10",
];

export const clientesIniciales: Cliente[] = [
  {
    id: "CL-001",
    nombre: "Andrea Flores",
    direccion: "Av. Los Pinos 123, La Paz",
    telefono: "720 48126",
    modeloCelular: "Samsung A24",
    correo: "andrea.flores@email.com",
    activo: true,
    fechaRegistro: "24 nov 2026",
  },
  {
    id: "CL-002",
    nombre: "Carlos Méndez",
    direccion: "Av. Los Pinos 123, La Paz",
    telefono: "765 20391",
    modeloCelular: "Hot 30i",
    correo: "",
    activo: true,
    fechaRegistro: "23 nov 2026",
  },
  {
    id: "CL-003",
    nombre: "María Elena Quispe",
    direccion: "Av. Los Pinos 123, La Paz",
    telefono: "699 43018",
    modeloCelular: "Tecno 6 Go",
    correo: "maria.quispe@email.com",
    activo: true,
    fechaRegistro: "21 nov 2026",
  },
];
