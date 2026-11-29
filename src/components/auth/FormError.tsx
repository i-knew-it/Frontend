// 서버 에러 등 폼 전체에 대한 에러 문구
const FormError = ({ message }: { message: string | null }) => {
  if (!message) return null

  return (
    <p role="alert" className="rounded-2xl bg-destructive/10 px-4 py-3 text-sm text-destructive">
      {message}
    </p>
  )
}

export default FormError
