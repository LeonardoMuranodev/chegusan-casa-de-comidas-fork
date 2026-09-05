import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { LogIn, UserPlus } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import * as authService from '../services/auth'
import { ApiError } from '../services/api'

// Esquema base para validaciones de contraseñas compartidas
const passwordSchema = z
  .string()
  .min(5, { message: 'Mínimo 5 caracteres' })
  .regex(/[a-z]/, { message: 'Debe contener al menos una minúscula' })
  .regex(/[A-Z]/, { message: 'Debe contener al menos una mayúscula' })
  .regex(/[0-9]/, { message: 'Debe contener un número' })

const loginSchema = z.object({
  email: z.string().email({ message: 'Email inválido, utiliza el formato correcto.' }),
  password: passwordSchema,
})

const registerSchema = z.object({
  name: z.string().min(3, { message: 'Mínimo 3 letras' }).regex(/^[a-zA-Z\s]*$/, { message: 'Solo letras permitidas' }),
  lastName: z.string().min(3, { message: 'Mínimo 3 letras' }).regex(/^[a-zA-Z\s]*$/, { message: 'Solo letras permitidas' }),
  phone: z.string().min(6, { message: 'Teléfono no válido' }).regex(/^[0-9]+$/, { message: 'Solo números' }),
  email: z.string().email({ message: 'Email inválido, utiliza el formato correcto.' }),
  password: passwordSchema,
  confirmPassword: z.string().min(1, 'Requerido')
}).refine((data) => data.password === data.confirmPassword, {
  message: "Las contraseñas no coinciden",
  path: ["confirmPassword"],
})

type LoginFormData = z.infer<typeof loginSchema>
type RegisterFormData = z.infer<typeof registerSchema>

function LoginPage() {
  const [isLogin, setIsLogin] = useState(true)
  const [serverError, setServerError] = useState<string | null>(null)
  const navigate = useNavigate()
  const { login: authenticateUser } = useAuth()

  // Formulario de uso dinámico. TypeScript se queja menos si usamos any o dividimos. Lo adaptamos con Object para simplificar.
  const {
    register,
    handleSubmit,
    setValue,
    setError,
    formState: { errors },
    reset
  } = useForm<any>({
    resolver: zodResolver(isLogin ? loginSchema : registerSchema),
    mode: 'onTouched'
  })

  const onSubmit = async (data: any) => {
    setServerError(null)
    try {
      if (isLogin) {
        const responseData = await authService.login({ email: data.email, password: data.password });
        authenticateUser(responseData);
        navigate('/');
      } else {
        const responseData = await authService.register(data);
        authenticateUser(responseData);
        navigate('/');
      }
    } catch (err: any) {
      console.error("Fallo de Autenticación:", err);

      if (err instanceof ApiError) {
        if (err.code === 'VALIDATION_ERROR' && err.issues) {
          err.issues.forEach((issue: any) => {
            const fieldMap: any = { first_name: 'name', last_name: 'lastName' };
            const targetField = fieldMap[issue.field] || issue.field;
            setError(targetField, { type: 'server', message: issue.message });
          });
          setServerError("Por favor, revisa los campos marcados en rojo.");
        } else {
          setServerError(err.message);
        }
      } else {
        setServerError("Error interno del servidor");
      }
    }
  }

  const toggleMode = (e: React.MouseEvent) => {
    e.preventDefault()
    setIsLogin(!isLogin)
    setServerError(null)
    reset()
  }

  // Sanitizado en tiempo real para Nombre
  const handleNameInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value.replace(/[^a-zA-Z\s]/g, '')
    setValue('name', val, { shouldValidate: true })
  }

  const handleLastNameInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value.replace(/[^a-zA-Z\s]/g, '')
    setValue('lastName', val, { shouldValidate: true })
  }

  const handlePhoneInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value.replace(/[^0-9]/g, '')
    setValue('phone', val, { shouldValidate: true })
  }

  return (
    <div className="flex-1 max-w-[640px] mx-auto w-full px-4 py-8 mt-12">
      <div className="bg-[rgba(255,251,234,0.08)] backdrop-blur-xl text-[#FFFBEA] rounded-[28px] border-[1.5px] border-[#1A1A1A] overflow-hidden">
        <div className="bg-ink text-white px-6 py-5 flex justify-between items-center border-b border-[#1A1A1A]">
          <span className="font-display font-bold text-xl uppercase tracking-wider">
            {isLogin ? 'Ingresar' : 'Registrarse'}
          </span>
        </div>

        <form className="p-6 grid gap-4" onSubmit={handleSubmit(onSubmit)} noValidate>

          {serverError && (
            <div className="bg-[#1A1A1A]/80 border-[1.5px] border-brand text-[#FFFBEA] flex items-center justify-center text-xs tracking-wider px-4 py-3 rounded-full font-bold uppercase w-full">
              {serverError}
            </div>
          )}

          {!isLogin && (
            <>
              <div className="grid grid-cols-2 gap-4">
                <label className="grid gap-1.5">
                  <span className="text-xs font-bold tracking-widest opacity-60">NOMBRE *</span>
                  <input
                    type="text"
                    placeholder="Juan"
                    {...register('name')}
                    onChange={handleNameInput} // Intercepción en tiempo real
                    className={`h-11 bg-zinc-50 border-[1.5px] rounded-full px-4 text-sm focus:bg-white text-[#131313] outline-none ${errors.name ? 'border-brand' : 'border-[#1A1A1A]'}`}
                  />
                  {errors.name && <span className="text-[10px] text-brand font-bold">{errors.name.message as string}</span>}
                </label>

                <label className="grid gap-1.5">
                  <span className="text-xs font-bold tracking-widest opacity-60">APELLIDO *</span>
                  <input
                    type="text"
                    placeholder="Pérez"
                    {...register('lastName')}
                    onChange={handleLastNameInput} // Intercepción en tiempo real
                    className={`h-11 bg-zinc-50 border-[1.5px] rounded-full px-4 text-sm focus:bg-white text-[#131313] outline-none ${errors.lastName ? 'border-brand' : 'border-[#1A1A1A]'}`}
                  />
                  {errors.lastName && <span className="text-[10px] text-brand font-bold">{errors.lastName.message as string}</span>}
                </label>
              </div>

              <label className="grid gap-1.5">
                <span className="text-xs font-bold tracking-widest opacity-60">NRO DE TELÉFONO *</span>
                <input
                  type="text"
                  placeholder="1145678900"
                  {...register('phone')}
                  onChange={handlePhoneInput} // Solo números
                  className={`h-11 bg-zinc-50 border-[1.5px] rounded-full px-4 text-sm focus:bg-white text-[#131313] outline-none ${errors.phone ? 'border-brand' : 'border-[#1A1A1A]'}`}
                />
                {errors.phone && <span className="text-[10px] text-brand font-bold">{errors.phone.message as string}</span>}
              </label>
            </>
          )}

          <label className="grid gap-1.5">
            <span className="text-xs font-bold tracking-widest opacity-60">EMAIL *</span>
            <input
              type="email"
              placeholder="juan@ejemplo.com"
              {...register('email')}
              className={`h-11 bg-zinc-50 border-[1.5px] rounded-full px-4 text-sm focus:bg-white text-[#131313] outline-none ${errors.email ? 'border-brand' : 'border-[#1A1A1A]'}`}
            />
            {errors.email && <span className="text-[10px] text-brand font-bold">{errors.email.message as string}</span>}
          </label>

          <label className="grid gap-1.5">
            <span className="text-xs font-bold tracking-widest opacity-60">CONTRASEÑA *</span>
            <input
              type="password"
              placeholder="Tu contraseña"
              {...register('password')}
              className={`h-11 bg-zinc-50 border-[1.5px] rounded-full px-4 text-sm outline-none focus:bg-white text-[#131313] ${errors.password ? 'border-brand' : 'border-[#1A1A1A]'}`}
            />
            {errors.password && <span className="text-[10px] text-brand font-bold">{errors.password.message as string}</span>}
          </label>

          {!isLogin && (
            <label className="grid gap-1.5">
              <span className="text-xs font-bold tracking-widest opacity-60">CONFIRMAR CONTRASEÑA *</span>
              <input
                type="password"
                placeholder="Confirmar"
                {...register('confirmPassword')}
                className={`h-11 bg-zinc-50 border-[1.5px] rounded-full px-4 text-sm outline-none focus:bg-white text-[#131313] ${errors.confirmPassword ? 'border-brand' : 'border-[#1A1A1A]'}`}
              />
              {errors.confirmPassword && <span className="text-[10px] text-brand font-bold">{errors.confirmPassword.message as string}</span>}
            </label>
          )}

          {isLogin && (
            <a href="#" className="text-xs font-bold underline text-right opacity-80 hover:opacity-100">
              ¿Olvidaste tu contraseña?
            </a>
          )}

          <button type="submit" className="bg-brand text-white rounded-full py-3 mt-2 font-bold flex items-center justify-center gap-2 hover:opacity-90">
            {isLogin ? (
              <>Ingresar <LogIn className="w-4 h-4" /></>
            ) : (
              <>Crear Cuenta <UserPlus className="w-4 h-4" /></>
            )}
          </button>

          <div className="text-center text-xs font-bold mt-2">
            {isLogin ? '¿No tenés cuenta? ' : '¿Ya tienes una cuenta? '}
            <a href="#" onClick={toggleMode} className="underline hover:text-sun">
              {isLogin ? 'Creá una acá' : 'Ingresa acá'}
            </a>
          </div>
        </form>
      </div>
    </div>
  )
}

export default LoginPage
