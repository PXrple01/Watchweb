// The editions of the recap in the order of the years. Every year has one of its own, so
// nothing has to be built for the next ones. After the last one it starts all over.
import { t } from '../ui.js'

export const editions = [
  {id:'videotape', name:() => t('Videokassette','Videotape')},
  {id:'mixtape', name:() => 'Mixtape'},
  {id:'cinema', name:() => t('Filmrolle','Film reel')},
  {id:'calendar', name:() => t('Abreißkalender','Tear-off calendar')},
  {id:'departures', name:() => t('Fallblatt','Split-flap board')},
  {id:'record', name:() => t('Schallplatte','Record')},
  {id:'teletext', name:() => t('Videotext','Teletext')},
  {id:'arcade', name:() => t('Pixelspiel','Pixel game')},
  {id:'stars', name:() => t('Sternenhimmel','Night sky')},
  {id:'newspaper', name:() => t('Extrablatt','Extra edition')},
  {id:'manga', name:() => t('Mangaheft','Manga')},
  {id:'elevator', name:() => t('Fahrstuhl','Elevator')},
  {id:'capsules', name:() => t('Kapselautomat','Capsule machine')},
  {id:'paper', name:() => t('Papiertheater','Paper theatre')},
  {id:'fireworks', name:() => t('Feuerwerk','Fireworks')}
]
export const firstYear = 2026
export const editionOf = year => editions[((year-firstYear)%editions.length+editions.length)%editions.length]
