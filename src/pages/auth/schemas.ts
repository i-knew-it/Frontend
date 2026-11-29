import { z } from 'zod'

// 노션 "인증 API 연동 안내"의 규칙과 동일하게 맞춤

const email = z
  .string()
  .trim()
  .min(1, '이메일을 입력해 주세요.')
  .pipe(z.email('올바른 이메일 형식이 아니에요.'))

export const loginSchema = z.object({
  email,
  password: z.string().min(1, '비밀번호를 입력해 주세요.'),
})

// 비밀번호: 8~72자, 영문 대문자·소문자·숫자·특수문자 각 1개 이상, 공백 불가
const password = z
  .string()
  .min(8, '비밀번호는 8자 이상이어야 해요.')
  .max(72, '비밀번호는 72자 이하여야 해요.')
  .regex(/^\S*$/, '비밀번호에 공백은 쓸 수 없어요.')
  .regex(/[A-Z]/, '영문 대문자를 1개 이상 넣어 주세요.')
  .regex(/[a-z]/, '영문 소문자를 1개 이상 넣어 주세요.')
  .regex(/[0-9]/, '숫자를 1개 이상 넣어 주세요.')
  .regex(/[^A-Za-z0-9]/, '특수문자를 1개 이상 넣어 주세요.')

// 닉네임: 2~20자, 한글·영문·숫자·_ (중복 허용)
const nickname = z
  .string()
  .trim()
  .min(2, '닉네임은 2자 이상이어야 해요.')
  .max(20, '닉네임은 20자 이하여야 해요.')
  .regex(/^[가-힣a-zA-Z0-9_]+$/, '닉네임은 한글, 영문, 숫자, _만 쓸 수 있어요.')

export const signupSchema = z
  .object({
    email,
    password,
    passwordConfirm: z.string().min(1, '비밀번호를 한 번 더 입력해 주세요.'),
    nickname,
  })
  .refine((data) => data.password === data.passwordConfirm, {
    message: '비밀번호가 일치하지 않아요.',
    path: ['passwordConfirm'],
  })

export type LoginForm = z.infer<typeof loginSchema>
export type SignupForm = z.infer<typeof signupSchema>
