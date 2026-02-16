import { z } from 'zod';

// Helper para converter FormData em objeto (formData.get retorna string | File | null)
const formString = (val: unknown) => (val == null ? '' : String(val).trim());

export const signInSchema = z.object({
  email: z.preprocess(
    formString,
    z.string().min(1, 'E-mail é obrigatório').email('Informe um e-mail válido')
  ),
  password: z.preprocess(
    formString,
    z.string().min(1, 'Senha é obrigatória')
  )
});

export const signUpSchema = z
  .object({
    name: z.preprocess(
      formString,
      z
        .string()
        .min(1, 'Nome é obrigatório')
        .min(2, 'Nome deve ter no mínimo 2 caracteres')
    ),
    email: z.preprocess(
      formString,
      z.string().min(1, 'E-mail é obrigatório').email('Informe um e-mail válido')
    ),
    password: z.preprocess(
      formString,
      z.string().min(8, 'A senha deve ter no mínimo 8 caracteres')
    ),
    passwordConfirm: z.preprocess(
      formString,
      z.string().min(1, 'Confirme sua senha')
    ),
    consent: z
      .union([z.literal('on'), z.null(), z.undefined()])
      .refine((val) => val === 'on', {
        message: 'Você precisa concordar com os termos para criar a conta'
      })
  })
  .refine((data) => data.password === data.passwordConfirm, {
    message: 'As senhas não coincidem',
    path: ['passwordConfirm']
  });

export type SignInFormData = z.infer<typeof signInSchema>;
export type SignUpFormData = z.infer<typeof signUpSchema>;
