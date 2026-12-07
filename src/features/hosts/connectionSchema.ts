import { z } from 'zod';

export const formSchema = z
  .object({
    host: z.string().min(1, 'Host is required'),
    port: z.number().min(1, 'Port is required').default(22),
    username: z.string().min(1, 'Username is required'),
    authMethod: z.enum(['password', 'privateKey']),
    password: z.string().optional(),
    privateKeyText: z.string().optional(),
    privateKeyFile: z.instanceof(File).optional(),
    saveCredentials: z.boolean(),
    localName: z.string().optional(),
  })
  .refine(
    (data) => {
      if (data.authMethod === 'password') {
        return !!data.password;
      } else {
        return !!data.privateKeyText || !!data.privateKeyFile;
      }
    },
    {
      message: 'Please provide either a password or a private key',
      path: ['authMethod'],
    }
  );

export type FormValues = z.infer<typeof formSchema>;

export const DEFAULT_FORM_VALUES: FormValues = {
  host: '',
  port: 22,
  username: '',
  authMethod: 'password',
  password: '',
  privateKeyText: '',
  saveCredentials: false,
  localName: '',
};
