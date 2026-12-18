import { z } from 'zod'

// 백엔드 검사 규칙(SignupRequest, PasswordPolicy, Nickname)과 동일하게 맞춤

const email = z
  .string()
  .trim()
  .min(1, '이메일을 입력해 주세요.')
  .max(255, '이메일은 255자 이하여야 해요.')
  // Zod 기본 이메일 규칙은 백엔드(@Email)보다 엄격해서 a!b@ex.com 같은 주소를 막음
  // 브라우저 기본 이메일 규칙(html5Email)이 백엔드와 가까움
  .pipe(z.email({ pattern: z.regexes.html5Email, error: '올바른 이메일 형식이 아니에요.' }))

export const loginSchema = z.object({
  email,
  password: z.string().min(1, '비밀번호를 입력해 주세요.'),
})

// 비밀번호: 8~72자, 영문 대문자·소문자·숫자·특수문자 각 1개 이상, 공백 불가
// 특수문자는 키보드 기호(ASCII)만 인정 (백엔드와 같은 기준. 한글 등은 특수문자로 치지 않음)
const password = z
  .string()
  .min(8, '비밀번호는 8자 이상이어야 해요.')
  .max(72, '비밀번호는 72자 이하여야 해요.')
  .regex(/^\S*$/, '비밀번호에 공백은 쓸 수 없어요.')
  .regex(/[A-Z]/, '영문 대문자를 1개 이상 넣어 주세요.')
  .regex(/[a-z]/, '영문 소문자를 1개 이상 넣어 주세요.')
  .regex(/[0-9]/, '숫자를 1개 이상 넣어 주세요.')
  .regex(/[!-/:-@[-`{-~]/, '특수문자(!, @, # 등)를 1개 이상 넣어 주세요.')
  // 백엔드 암호화(bcrypt)가 72바이트까지만 반영해서 바이트 수도 따로 검사 (한글은 1자에 3바이트)
  .refine((value) => new TextEncoder().encode(value).length <= 72, '비밀번호가 너무 길어요.')

// 닉네임: 2~20자, 한글·영문·숫자·_
// 중복 여부는 서버가 판단함 (활성 계정 안에서 대소문자 구분 없이 유일. 가입 화면의 중복 확인 버튼과 가입 응답 409로 알려 줌)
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

// 메일로 받은 6자리 숫자 (앞자리가 0일 수 있어서 숫자가 아닌 문자열로 다룸)
export const emailCodeSchema = z
  .string()
  .trim()
  .regex(/^\d{6}$/, '메일로 받은 6자리 숫자를 입력해 주세요.')

export const forgotPasswordSchema = z.object({ email })

// 새 비밀번호도 가입 때와 같은 규칙
export const resetPasswordSchema = z
  .object({
    newPassword: password,
    newPasswordConfirm: z.string().min(1, '비밀번호를 한 번 더 입력해 주세요.'),
  })
  .refine((data) => data.newPassword === data.newPasswordConfirm, {
    message: '비밀번호가 일치하지 않아요.',
    path: ['newPasswordConfirm'],
  })

// 마이페이지 닉네임 변경 (가입과 같은 규칙)
export const nicknameSchema = z.object({ nickname })

// 로그인한 상태의 비밀번호 변경. 새 비밀번호는 가입 때와 같은 규칙
export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, '지금 쓰는 비밀번호를 입력해 주세요.'),
    newPassword: password,
    newPasswordConfirm: z.string().min(1, '비밀번호를 한 번 더 입력해 주세요.'),
  })
  .refine((data) => data.newPassword === data.newPasswordConfirm, {
    message: '비밀번호가 일치하지 않아요.',
    path: ['newPasswordConfirm'],
  })
  .refine((data) => data.newPassword !== data.currentPassword, {
    message: '지금과 다른 비밀번호를 입력해 주세요.',
    path: ['newPassword'],
  })

export type LoginForm = z.infer<typeof loginSchema>
export type SignupForm = z.infer<typeof signupSchema>
export type ForgotPasswordForm = z.infer<typeof forgotPasswordSchema>
export type ResetPasswordForm = z.infer<typeof resetPasswordSchema>
export type NicknameForm = z.infer<typeof nicknameSchema>
export type ChangePasswordForm = z.infer<typeof changePasswordSchema>
