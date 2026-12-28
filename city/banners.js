// The wide pictures above a series or manga. The recap uses them as well.
import { asset, english } from './ui.js'

export const banners = {
  bleach:[['bleach','Ichigo'],['bleach2','Mondlicht','Moonlight'],['bleach3','Rukia']],
  ippo:[['ippo','Ippo'],['ippo2','Deckung','Guard'],['ippo3','Ring']],
  monster:[['monster','Tenma'],['monster2','Johan'],['monster3','Prag','Prague']],
  fmab:[['fmab','Elric-Brüder','Elric brothers'],['fmab2','Vollmond','Full moon'],['fmab3','Alchemie','Alchemy']],
  onepiece: [['onepiece','Ruffy','Luffy'],['sea','Flying Lamb','Going Merry'],['sword','Zorro','Zoro']],
  naruto: [['naruto','Naruto'],['leaf','Konoha'],['night','Kakashi']],
  shangrila:[['shangrila','Höhenflug','Soaring'],['shangrila2','Nachtjagd','Night hunt'],['shangrila3','Hasenreich','Rabbit realm']],
  aoashi:[['aoashi','Probetraining','Tryout'],['aoashi2','Vogelblick','Bird’s-eye view'],['aoashi3','Platzregen','Downpour']],
  shadow:[['shadow','Dächer','Rooftops'],['shadow2','Mondschein','Moonlight'],['shadow3','Blutmond','Blood moon']],
  bluelock:[['bluelock','Stadion','Stadium'],['bluelock2','Umkleide','Locker room'],['bluelock3','Arena'],
    ['bluelock4','Finale','Final'],['bluelock5','Sprint'],['bluelock6','Einlauf','Tunnel']],
  pickmeup:[['pickmeup','Beschwörung','Summoning'],['pickmeup2','Lagerfeuer','Campfire'],['pickmeup3','Turm','Tower'],
    ['pickmeup4','Tor','Gateway'],['pickmeup5','Sprung','Leap'],['pickmeup6','Beute','Loot']],
  overgeared:[['overgeared','Amboss','Anvil'],['overgeared2','Werkbank','Workbench'],['overgeared3','Aufbruch','Departure'],
    ['overgeared4','Blitz','Lightning'],['overgeared5','Gießerei','Foundry'],['overgeared6','Königreich','Kingdom']],
  custom: [['train','Küstenbahn','Coastal train'],['mountain','Fuji'],['city','Tokio','Tokyo']]
}
// Vertical focal points keep faces in the shallow desktop banner.
export const bannerFocus = {aoashi:3,aoashi2:9,shangrila3:0,shadow3:6,bleach:59,bleach2:21,bleach3:11,ippo:23,ippo2:0,ippo3:12,
  monster:18,monster2:49,monster3:78,fmab:10,fmab2:20,fmab3:0}
// On phones the sides are cropped. Keep the subject clear of the lettering.
export const bannerSide = {aoashi2:18,aoashi3:37,bluelock4:45,bluelock5:42,pickmeup5:31,overgeared4:42,overgeared6:43}
export const bannerName = b => (english && b[2]) || b[1]
export const imageFor = banner => asset('assets/' + banner[0] + '.webp')
