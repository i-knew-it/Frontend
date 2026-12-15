import { useState } from 'react'

// 멤버 사진 (없거나 주소가 만료돼 못 불러오면 닉네임 첫 글자)
const MemberAvatar = ({ nickname, imageUrl }: { nickname: string; imageUrl: string | null }) => {
  const [brokenUrl, setBrokenUrl] = useState<string | null>(null)

  if (imageUrl && imageUrl !== brokenUrl) {
    return (
      <img
        src={imageUrl}
        alt=""
        className="size-10 shrink-0 rounded-full object-cover"
        onError={() => setBrokenUrl(imageUrl)}
      />
    )
  }
  return (
    <span
      aria-hidden="true"
      className="grid size-10 shrink-0 place-items-center rounded-full bg-muted text-sm font-semibold text-muted-foreground"
    >
      {nickname.slice(0, 1)}
    </span>
  )
}

export default MemberAvatar
