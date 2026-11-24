import galaxyA54 from '../../../assets/screens/samsung-galaxy-a54-frame.jpg'
import iphone12 from '../../../assets/screens/iphone-12-oled.jpg'
import iphone11 from '../../../assets/screens/iphone-11-incell.jpg'
import redmiNote11 from '../../../assets/screens/redmi-note-11-amoled.jpg'
import motoG54 from '../../../assets/screens/motorola-moto-g54-frame.png'
import redmiNote10Pro from '../../../assets/screens/redmi-note-10-pro-amoled.png'

export type TecnologiaPantallaPublica = 'LCD' | 'Incell' | 'AMOLED'

export type PantallaPublica = {
  id: string
  marca: string
  modelo: string
  compatibilidad: string
  tecnologia: TecnologiaPantallaPublica
  presentacion: 'Con marco' | 'Sin marco'
  panel: string
  calidad: string
  stock: number
  precio: number
  imagen: string
}

export const pantallasPublicas: PantallaPublica[] = [
  {
    id: 'PT-0418', marca: 'Samsung', modelo: 'Galaxy A54 5G', compatibilidad: 'SM-A546E / A546B',
    tecnologia: 'AMOLED', presentacion: 'Con marco', panel: 'Módulo compatible', calidad: 'Service Pack compatible',
    stock: 4, precio: 980, imagen: galaxyA54,
  },
  {
    id: 'PT-0412', marca: 'Apple', modelo: 'iPhone 12 / 12 Pro', compatibilidad: 'A2172 / A2402 / A2403',
    tecnologia: 'AMOLED', presentacion: 'Sin marco', panel: 'Panel original, glass cambiado', calidad: 'OLED original reacondicionado',
    stock: 2, precio: 1250, imagen: iphone12,
  },
  {
    id: 'PT-0409', marca: 'Apple', modelo: 'iPhone 11', compatibilidad: 'A2111 / A2221 / A2223',
    tecnologia: 'Incell', presentacion: 'Sin marco', panel: 'Módulo compatible', calidad: 'Premium COF',
    stock: 7, precio: 490, imagen: iphone11,
  },
  {
    id: 'PT-0401', marca: 'Xiaomi', modelo: 'Redmi Note 11', compatibilidad: '2201117TG / 2201117TY',
    tecnologia: 'AMOLED', presentacion: 'Con marco', panel: 'Módulo compatible', calidad: 'Compatible AAA',
    stock: 1, precio: 620, imagen: redmiNote11,
  },
  {
    id: 'PT-0397', marca: 'Motorola', modelo: 'Moto G54 5G', compatibilidad: 'XT2343-1 / XT2343-2',
    tecnologia: 'LCD', presentacion: 'Con marco', panel: 'Módulo compatible', calidad: 'Compatible premium',
    stock: 3, precio: 430, imagen: motoG54,
  },
  {
    id: 'PT-0400', marca: 'Xiaomi', modelo: 'Redmi Note 10 Pro', compatibilidad: 'M2101K6G / M2101K6I',
    tecnologia: 'AMOLED', presentacion: 'Sin marco', panel: 'Panel original, glass cambiado', calidad: 'OLED original reacondicionado',
    stock: 0, precio: 760, imagen: redmiNote10Pro,
  },
]

export function estadoPantalla(stock: number) {
  if (stock === 0) return 'Agotada'
  if (stock <= 2) return `Últimas ${stock}`
  return 'Disponible'
}
