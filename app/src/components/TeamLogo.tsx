import { useState } from 'react'

interface TeamLogoProps {
  abbreviation: string
  logo: string
  size?: 'small' | 'large'
}

export function TeamLogo({
  abbreviation,
  logo,
  size = 'small',
}: TeamLogoProps) {
  const [failed, setFailed] = useState(false)

  if (!logo || failed) {
    return (
      <span className={`team-logo team-logo--${size} team-logo--fallback`}>
        {abbreviation}
      </span>
    )
  }

  return (
    <span className={`team-logo team-logo--${size}`}>
      <img
        src={logo}
        alt={`${abbreviation} logo`}
        onError={() => setFailed(true)}
      />
    </span>
  )
}
