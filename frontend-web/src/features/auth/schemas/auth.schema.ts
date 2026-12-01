import { z } from 'zod';

export const loginSchema = z.object({
  correo: z.string().email('Ingresa un correo válido'),
  clave: z.string().min(6, 'Mínimo 6 caracteres'),
});

export type LoginFormValues = z.infer<typeof loginSchema>;

export const registroClienteSchema = z.object({
  nombre_completo: z.string().min(2, 'Ingresa tu nombre completo'),
  correo: z.string().email('Ingresa un correo válido'),
  telefono: z.string().min(6, 'Ingresa un teléfono válido').optional().or(z.literal('')),
  clave: z.string().min(8, 'Mínimo 8 caracteres'),
});

export type RegistroClienteFormValues = z.infer<typeof registroClienteSchema>;

export const olvideClaveSchema = z.object({
  correo: z.string().email('Ingresa un correo válido'),
});

export const restablecerClaveSchema = z.object({
  token_recuperacion: z.string().min(10, 'Token inválido'),
  nueva_clave: z.string().min(8, 'Mínimo 8 caracteres'),
});
