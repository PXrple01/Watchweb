// The objects of every series: their names in German and English and the still picture that
// stands in when there is no 3D. The materials know an object by its place in this list.
export const names = {
  onepiece: ['Schatztruhe','Treasure chest'], naruto: ['Schriftrolle','Scroll'],
  compass: ['Kompass','Compass'], hat: ['Strohhut','Straw hat'], ramen: ['Ramen','Ramen'], headband: ['Stirnband','Headband'],
  zangetsu: ['Zangetsu','Zangetsu'], phone: ['Seelenruf-Handy','Soul pager'], badge: ['Ersatzabzeichen','Substitute badge'],
  glove: ['Boxhandschuh','Boxing glove'], bell: ['Ringglocke','Ring bell'], timer: ['Stoppuhr','Stopwatch'],
  casebag: ['Arztkoffer','Medical bag'], book: ['Bilderbuch','Picture book'], tape: ['Audiokassette','Cassette'],
  watch: ['Taschenuhr','Pocket watch'], journal: ['Notizbuch','Notebook'], circle: ['Transmutationskreis','Transmutation circle'],
  football: ['Fußball','Football'], board: ['Auswechseltafel','Substitution board'], padlock: ['Zahlenschloss','Combination lock'],
  capsule: ['Kapselautomat','Capsule machine'], herocard: ['Heldenkarte','Hero card'], tower: ['Turm','Tower'],
  anvil: ['Amboss','Anvil'], helmet: ['Ritterhelm','Helmet'], headset: ['VR-Brille','VR headset'],
  trophy: ['Siegerpokal','Victory cup'], tactics: ['Taktiktafel','Tactics board'], locker: ['Spind','Locker'],
  portal: ['Portal','Portal'], hourglass: ['Sanduhr','Hourglass'], mimic: ['Fangtruhe','Mimic'],
  gauntlet: ['Panzerhand','Gauntlet'], furnace: ['Schmelzofen','Furnace'], buckler: ['Sternschild','Star shield'],
  twinblades: ['Doppelklingen','Twin blades'], waystone: ['Wegkristall','Waystone'], cartridge: ['Spielmodul','Game cartridge'],
  cleat: ['Fußballschuh','Football boot'], whistle: ['Trillerpfeife','Whistle'], pitch: ['Stadion','Stadium'],
  piano: ['Flügel','Grand piano'], moonrose: ['Mondrose','Moon rose'], purse: ['Geldbeutel','Coin purse']
}
const choices = (...keys) => keys.map(key => ({name:names[key][0], english:names[key][1], image:`props/${key}.png`, key}))
export const propChoices = {
  onepiece: choices('onepiece','compass','hat'),
  naruto: choices('naruto','ramen','headband'),
  bleach: choices('zangetsu','phone','badge'),
  ippo: choices('glove','bell','timer'),
  monster: choices('casebag','book','tape'),
  fmab: choices('watch','journal','circle'),
  shangrila: choices('twinblades','waystone','cartridge'),
  aoashi: choices('cleat','whistle','pitch'),
  shadow: choices('piano','moonrose','purse'),
  bluelock: choices('football','board','padlock','trophy','tactics','locker'),
  pickmeup: choices('capsule','herocard','tower','portal','hourglass','mimic'),
  overgeared: choices('anvil','helmet','headset','gauntlet','furnace','buckler'),
  custom: choices('compass','ramen','onepiece')
}
