import { picture } from '@/images'
import './Start.css'

const LOGO = '/loader logo.png'

export default function Start() {
  return (
    <div className="start">
      <div className="start__logo">
        <img className="start__base" {...picture(LOGO, 'min(30vw, 300px)')} alt="Diversion 2K27" />
        <img className="start__shine" {...picture(LOGO, 'min(30vw, 300px)')} alt="" aria-hidden="true" />
      </div>
    </div>
  )
}
