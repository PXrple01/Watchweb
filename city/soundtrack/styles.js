// What the band of each series plays. Every tune, chord and rhythm is made up for this page,
// nothing is taken from an anime. A series that you add yourself gets one of the evening tunes.
// What the songs are called stands in song.js.
//
// Times are ticks, twelve to a quarter. "plan" says how many episodes go into the bars of a
// quiet, a middle and a loud verse. "lead" lists who plays the tune: voice, shift, force.
// "speed" is how fast the tape runs, see scene.js.
import { dice } from './dice.js'

const each = (list, act) => list.forEach(act)
const strum = (k, voice, tones, at, length, force, spread) => each(spread<0 ? [...tones].reverse() : tones,(pitch,i) => k.add(voice,at+i*Math.abs(spread),pitch,length,force*(1-i*.06)))

const styles = {
  // A song for the crew: somebody whistles, the others stamp on the deck and join the refrain.
  onepiece:{
    kit:'onepiece', gain:1, speed:2.1, bpm:153, bar:36, beat:18, root:62, scale:'major', reach:[-3,12], intro:2, room:1.5,
    plan:{1:[4,3,4,2],2:[4,4,5,3],3:[5,4,6,4]}, home:'D', open:'A7sus4', turn:'A7',
    lead:{1:[['whistle',12,1]],2:[['whistle',12,1],['uke',0,.5]],3:[['whistle',12,1],['reed',0,.8],['uke',12,.35]]},
    parts:{
      A:{chords:'D G D A Bm G A D', tune:['0/4 18/7 30/6 12/4 6/5 24/7','0/5 18/5 12/3 30/7 6/4 24/6','0/4 18/0 12/2 30/1 6/3 24/0','0/1 18/1 12/-1 30/4 6/0 24/2',
        '0/5 18/7 30/6 12/5 6/4 24/7','0/5 18/3 12/4 30/5 24/4 6/5','0/4 18/1 12/3 30/-1 6/4 24/0','0/0 18/4 12/2 30/4 6/0 24/4']},
      B:{chords:'G A D Bm G A D D7', tune:['0/5 18/10 12/7 30/9 6/5 24/10','0/8 18/6 12/8 30/7 6/9 24/6','0/9 18/4 12/7 30/5 6/8 24/4','0/7 18/5 12/7 30/4 6/6 24/5',
        '0/5 18/10 12/7 30/9 6/5 24/10','0/8 18/8 12/9 30/6 6/8 24/7','0/7 18/9 30/8 12/7 6/6 24/9','0/7 18/4 12/5 30/6 6/7 24/4']},
      C:{chords:'Bm G D A Bm G Em A', tune:['0/2 18/5 30/4 12/2 6/1 24/5','0/3 18/5 12/4 30/3 6/3 24/4','0/2 18/4 12/2 30/2 6/1 24/3','0/1 18/-1 30/1 12/0 6/1 24/-1',
        '0/5 18/7 12/5 30/6 6/4 24/7','0/5 18/3 12/4 30/4 6/5 24/3','0/5 18/3 12/4 30/2 6/5 24/3','0/1 18/4 12/1 30/4 6/2 24/4']}
    },
    band(b, k) {
      const low = k.bass(b.chord,41), t = k.voicing(b.chord,69,3)
      k.add('bass',b.at,low,15,.95)
      k.add('bass',b.at+18,k.fifth(b.chord,41),15,.72)
      if (b.fill && !b.last) k.add('bass',b.at+30,k.fifth(b.chord,41),6,.5)
      if (b.last) strum(k,'uke',t,b.at,34,.5,1.6)
      else each([[6,.3,.7],[12,.46,-.6],[24,.3,.7],[30,.46,-.6]],([at,force,spread]) => strum(k,'uke',t,b.at+at,9,force,spread))
      if (b.level>=2) {
        const deep = k.voicing(b.chord,62,3)
        each(b.last ? [[0,36]] : [[0,15],[18,16]],([at,length]) => each(deep,pitch => k.add('reed',b.at+at,pitch,length,at ? .28 : .36)))
        k.add('stomp',b.at,0,0,.8)
        k.add('clap',b.at+18,0,0,.42)
      }
      if (b.level===3) {
        each(k.voicing(b.chord,56,3),pitch => k.add('crew',b.at,pitch,34,.4))
        k.add('stomp',b.at+18,0,0,.45)
        for (let at=0; at<36; at+=6) k.add('tamb',b.at+at,0,0,at===18 ? .4 : at%18===12 ? .24 : .13)
      } else if (!b.intro && !b.last) each([12,30],at => k.add('shaker',b.at+at,0,0,.16))
      if (b.fill && b.level>=2 && !b.last) {
        k.add('stomp',b.at+24,0,0,.4)
        k.add('stomp',b.at+30,0,0,.6)
      }
      if (b.intro && b.slot===0) k.add('wave',b.at,0,0,.7)
      if (b.fresh) k.add('shipbell',b.at,0,0,b.level===3 ? .42 : .3)
    }
  },

  // A music box in an empty room. It runs down, and with every new arc somebody winds it up again.
  monster:{
    kit:'monster', gain:1.41, speed:1.25, bpm:96, bar:36, beat:12, root:69, scale:'minor', reach:[-4,12], intro:2, tail:4.5, room:2.6, wow:1,
    pace:b => b.last ? 1.5 : b.intro ? 1 : .97+.03*Math.min(7,b.slot)+(b.fill ? .06 : 0),
    plan:{1:[3,2,3,1],2:[3,3,4,2],3:[4,3,5,3]}, home:'Am', open:'E7', turn:'E7',
    lead:{1:[['box',0,1]],2:[['box',0,1]],3:[['box',0,1],['celesta',12,.34]]},
    parts:{
      A:{chords:'Am Dm E7 Am F Dm Bdim E7', tune:['0/4 24/2 12/4 18/3 30/1','0/3 24/5 12/4 6/3 30/4','0/4 24/8 12/6 18/7 6/4','0/9 24/7 12/8 30/6 6/9','0/7 24/5 12/6 30/4 6/7','0/5 24/3 12/4 30/2 6/5','0/3 24/1 12/2 30/0 6/3','0/-1 24/1 12/0 30/3 18/0']},
      B:{chords:'F C Dm Am F C E7 Am', tune:['0/7 24/9 12/8 30/10 6/7','0/9 24/6 12/8 30/6 6/10','0/5 24/7 12/6 30/6 6/5','0/7 24/4 12/6 30/5 6/7','0/7 24/9 12/8 30/10 6/7','0/11 24/9 12/10 30/9 6/11','0/8 24/6 12/7 30/6 6/8','0/7 24/4 12/7 18/5 30/3']},
      C:{chords:'Dm Am E7 Am Dm Am Bdim E7', tune:['0/5 24/3 12/4 30/3 6/5','0/4 24/2 12/3 30/1 6/4','0/1 24/3 12/2 30/3 6/1','0/2 24/0 12/1 30/1 6/2','0/3 24/7 12/5 30/6 6/4','0/4 24/2 12/3 30/2 6/5','0/3 24/5 12/4 30/5 6/3','0/4 24/-1 12/1 30/0 6/3']}
    },
    band(b, k) {
      const low = k.bass(b.chord,57), t = k.voicing(b.chord,65,3)
      k.add('box',b.at,low,30,.62)
      if (b.last) each(t,(pitch,i) => k.add('box',b.at+6+i*3,pitch,30,.34))
      else {
        k.add('box',b.at+12,t[1],20,.3)
        k.add('box',b.at+24,b.fill ? t[0] : t[2],20,.34)
      }
      if (b.level>=2 && !b.last) each(k.voicing(b.chord,57,3),pitch => k.add('strings',b.at,pitch,36,.42))
      if (b.level===3) {
        k.add('pizz',b.at,k.bass(b.chord,40),20,.7)
        k.add('pizz',b.at+24,k.fifth(b.chord,40),12,.36)
      }
      if (b.level===3 && b.slot%2===1) k.add('deep',b.at,k.bass(b.chord,38),34,.4)
      if (b.fresh && b.verse>0) k.add('crank',b.at-30,0,0,.3)
      if (b.intro && b.slot===0) k.add('crank',b.at-6,0,0,.42)
    }
  },

  // Wind in the leaves: a bamboo flute, a koto and the drums of a village festival.
  naruto:{
    kit:'naruto', gain:1.4, speed:1.7, bpm:98, bar:48, beat:12, root:62, scale:'minor', reach:[-3,12], intro:2, tail:4, room:2.2,
    plan:{1:[4,3,5,2],2:[5,4,6,3],3:[6,5,6,4]}, home:'Dm', open:'C/E', turn:'C',
    lead:{1:[['shaku',0,1]],2:[['shaku',0,1]],3:[['shaku',0,1],['shami',0,.7]]},
    parts:{
      A:{chords:'Dm Bb C Dm Dm Bb F C', tune:['0/4 36/6 24/4 18/3 12/4 42/4','0/7 24/5 36/3 18/6 12/7 42/4','0/3 24/6 36/8 18/4 12/3 42/7','0/7 24/4 36/2 18/6 12/7 42/3','0/7 36/9 24/7 18/6 12/7 42/8','0/9 24/7 36/5 18/8 12/9 42/6','0/6 36/4 24/6 18/7 12/6 42/3','0/6 24/3 36/1 18/4 12/6 42/2']},
      B:{chords:'Bb C Am Dm Bb C F C', tune:['0/9 36/7 24/9 18/10 12/9 42/8','0/8 36/6 24/8 18/9 12/8 42/7','0/6 24/8 36/6 18/7 12/6 42/5','0/7 24/4 36/6 18/6 12/7 42/7','0/9 36/7 24/9 18/10 12/9 42/8','0/10 24/8 36/6 18/9 12/10 42/7','0/9 24/11 36/9 18/10 12/9 42/10','0/10 24/8 36/6 18/9 12/10 42/4']},
      C:{chords:'Gm Dm Bb F Gm Dm Bb C', tune:['0/3 24/5 36/7 18/4 12/3 42/6','0/4 24/2 36/0 18/3 12/4 42/1','0/2 24/5 36/2 18/3 12/2 42/3','0/4 24/6 36/4 18/5 12/4 42/5','0/5 24/7 36/5 18/6 12/5 42/4','0/4 24/7 36/4 18/6 12/4 42/3','0/5 24/2 36/5 18/4 12/5 42/6','0/6 24/3 36/1 18/4 12/6 42/3']}
    },
    band(b, k) {
      const low = k.bass(b.chord,45), t = k.voicing(b.chord,65,3), run = [null,t[0],t[2],t[1],t[0]+12,t[2],t[1],t[2]]
      k.add('koto',b.at,low,40,.85)
      if (b.last) {
        strum(k,'koto',[...t,t[0]+12],b.at+4,44,.46,2.6)
        k.add('taiko',b.at,0,0,.5)
        k.add('gong',b.at,0,0,.34)
        return
      }
      run.forEach((pitch,i) => pitch && k.add('koto',b.at+i*6,pitch,16,i===4 ? .42 : i%2 ? .26 : .34))
      if (b.level>=2) {
        each(k.voicing(b.chord,60,3),pitch => k.add('strings',b.at,pitch,47,b.level===3 ? .5 : .36))
        each([[0,.62],[18,.3],[24,.44],[36,.3]],([at,force]) => k.add('taiko',b.at+at,0,0,force))
        if (b.fill) for (let i=0; i<4; i++) k.add('taiko',b.at+36+i*3,0,0,.2+i*.11)
      }
      if (b.level===3) {
        each([[30,.2],[42,.32]],([at,force]) => k.add('taiko',b.at+at,0,0,force))
        each([6,12,30],at => k.add('wood',b.at+at,0,0,.14))
      } else if (!b.intro) each([[12,.2],[30,.11],[36,.2]],([at,force]) => k.add('wood',b.at+at,0,0,force))
      if (b.fresh || (b.intro && b.slot===0)) k.add('gong',b.at,0,0,b.level===3 ? .5 : .34)
    }
  },

  // Two guitars, clapping hands and a blade that is drawn when a new arc begins.
  bleach:{
    kit:'bleach', gain:1.29, speed:2, bpm:112, bar:48, beat:12, root:64, scale:'minor', reach:[-2,12], intro:2, tail:4, room:1.7,
    plan:{1:[4,3,4,3],2:[5,4,5,4],3:[6,5,6,4]}, home:'Em', open:'B7', turn:'B7',
    lead:{1:[['nylon',0,1]],2:[['nylon',0,1]],3:[['nylon',0,1],['viol',12,.6]]},
    parts:{
      A:{chords:'Em D C B7 Em D C B7', tune:['0/4 18/7 36/6 12/4 30/7 42/5','0/3 18/6 36/5 12/3 30/6 42/4','0/2 18/5 36/4 12/2 30/5 42/3','0/1 18/4 36/6 12/1 30/4 42/6','0/7 18/9 36/8 12/7 30/9 42/7','0/6 18/8 36/7 12/6 30/8 42/6','0/5 18/7 36/6 12/5 30/7 42/5','0/4 18/6 36/8 12/4 30/6 42/6']},
      B:{chords:'C D Bm Em C D G B7', tune:['0/9 18/7 36/9 12/9 30/8 42/10','0/10 18/8 36/10 12/10 30/9 42/11','0/11 18/8 36/6 12/11 30/7 42/6','0/7 18/9 36/7 12/7 30/8 42/8','0/9 18/7 36/9 12/9 30/8 42/10','0/10 18/8 36/6 12/10 30/7 42/8','0/11 18/9 36/6 12/11 30/8 42/7','0/8 18/6 36/4 12/8 30/7 42/3']},
      C:{chords:'Am Em F Em Am Em F B7', tune:['0/5 18/3 36/4 12/5 30/3 42/5','0/4 18/2 36/0 12/4 30/1 42/1','0/1 18/3 36/5 12/1 30/4 42/3','0/4 18/2 36/4 12/4 30/3 42/3','0/7 18/5 36/6 12/7 30/5 42/7','0/7 18/4 36/2 12/7 30/4 42/3','0/3 18/5 36/3 12/3 30/4 42/2','0/4 18/1 36/-1 12/4 30/1 42/-1']}
    },
    band(b, k) {
      const low = k.bass(b.chord,40), t = k.voicing(b.chord,57,4)
      if (b.last) {
        strum(k,'steel',t,b.at,44,.62,1.3)
        k.add('bass',b.at,low,44,.9)
        k.add('cajon',b.at,0,0,.6)
        each([[24,.3],[30,.36],[36,.42]],([at,force]) => k.add('palmas',b.at+at,0,0,force))
        return
      }
      each(b.intro ? [[0,16,.5,.8],[18,16,.4,.8],[33,12,.34,-.7]] : [[0,8,.55,.6],[9,7,.3,-.5],[18,5,.42,.5],[24,8,.46,.6],[33,8,.34,-.5],[42,5,.4,.5]],([at,length,force,spread]) => strum(k,'steel',t,b.at+at,length,force*(b.level===3 ? 1 : .85),spread))
      k.add('bass',b.at,low,16,.95)
      k.add('bass',b.at+24,k.fifth(b.chord,40),16,.72)
      if (b.level>=2) k.add('bass',b.at+18,low,5,.55)
      if (b.intro) {
        if (b.slot===0) k.add('blade',b.at-2,0,0,.5)
        else each([[12,.24],[36,.3],[42,.36]],([at,force]) => k.add('palmas',b.at+at,0,0,force))
        return
      }
      if (b.level===1) {
        k.add('cajon',b.at,0,0,.5)
        k.add('cajon',b.at+27,0,0,.3)
        each([12,36],at => k.add('slap',b.at+at,0,0,.2))
      } else {
        each([[0,.65],[18,.34],[27,.4]],([at,force]) => k.add('cajon',b.at+at,0,0,force))
        each([12,36],at => k.add('slap',b.at+at,0,0,.42))
        for (let i=0; i<8; i++) if (i%2) k.add('slap',b.at+i*6+3,0,0,.1)
        each(k.voicing(b.chord,64,3),pitch => k.add('strings',b.at,pitch,47,b.level===3 ? .5 : .34))
        if (b.fill) each([[36,.24],[39,.3],[42,.36],[45,.42]],([at,force]) => k.add('slap',b.at+at,0,0,force))
      }
      if (b.level===3) {
        each([6,18,30,42],at => k.add('palmas',b.at+at,0,0,.32))
        if (b.slot%2) each([36,38,40,42],at => k.add('cast',b.at+at,0,0,.3))
      }
      if (b.fresh) k.add('blade',b.at-2,0,0,b.level===3 ? .55 : .36)
    }
  },

  // The gym before the fight: a skipping rope keeps the time, and the bell rings for every round.
  ippo:{
    kit:'ippo', gain:1.26, speed:2.2, bpm:126, bar:48, beat:12, root:57, scale:'major', reach:[0,15], intro:2, tail:4, room:1.4,
    plan:{1:[4,3,4,3],2:[5,4,6,3],3:[6,5,6,4]}, home:'A', open:'E7sus4', turn:'E7',
    lead:{1:[['marimba',0,1]],2:[['marimba',0,1],['epiano',12,.3]],3:[['marimba',0,1],['trumpet',0,.8]]},
    parts:{
      A:{chords:'A D E A F#m D E E', tune:['0/4 18/7 36/7 12/4 30/6 42/5','0/5 18/7 36/5 12/5 30/7 42/4','0/6 18/8 36/6 12/6 30/7 42/5','0/7 18/4 36/2 12/7 30/4 42/3','0/9 18/7 36/9 12/9 30/8 42/8','0/10 30/7 36/5 12/9 18/8 42/6','0/6 18/8 36/11 12/7 30/8 42/9','0/8 18/6 36/4 12/8 30/5 42/3']},
      B:{chords:'D E C#m F#m D E A A', tune:['0/10 18/12 36/10 12/9 30/11 42/9','0/11 18/13 36/11 12/10 30/12 42/10','0/11 18/9 36/11 12/11 30/10 42/10','0/9 18/7 36/5 12/9 30/6 42/6','0/10 18/12 36/10 12/9 30/11 42/9','0/11 18/13 36/11 12/12 30/12 42/13','0/14 18/11 36/9 12/14 30/11 42/10','0/11 18/9 36/7 12/11 30/8 42/8']},
      C:{chords:'F#m D A E F#m D Bm E', tune:['0/5 18/7 36/9 12/5 30/8 42/8','0/10 18/7 36/5 12/9 30/6 42/4','0/4 18/7 36/9 12/4 30/8 42/7','0/8 18/6 36/4 12/8 30/5 42/4','0/9 18/7 36/5 12/8 30/6 42/4','0/5 18/7 36/10 12/5 30/9 42/9','0/8 18/10 36/12 12/9 30/11 42/11','0/11 18/8 36/6 12/11 30/7 42/5']}
    },
    band(b, k) {
      const low = k.bass(b.chord,33), t = k.voicing(b.chord,64,3), rounds = (force, times) => { for (let i=0; i<times; i++) k.add('gong',b.at+i*4,0,0,force*(1-i*.08)) }
      if (b.last) {
        each(t,pitch => k.add('epiano',b.at,pitch,44,.5))
        k.add('bass',b.at,low,42,.9)
        k.add('kick',b.at,0,0,.9)
        k.add('crash',b.at,0,0,.34)
        rounds(.5,3)
        return
      }
      // The rope hits the floor a moment after it is swung.
      if (b.level<3) each([0,12,24,36],at => k.add('rope',b.at+at-4,0,0,b.level===2 ? .22 : .44))
      if (b.intro) {
        if (b.slot===0) rounds(.5,1)
        else each([0,6,12,18,24,30,36,42],(at,i) => k.add('bass',b.at+at,low,5,.4+i*.05))
        return
      }
      if (b.level===1) each([[0,10,.9],[18,5,.55],[24,10,.75],[42,5,.5]],([at,length,force]) => k.add('bass',b.at+at,low,length,force))
      else for (let i=0; i<8; i++) k.add('bass',b.at+i*6,i===6 ? k.fifth(b.chord,33) : i===3 ? low+12 : low,5,i%2 ? .6 : .92)
      each([[0,10,.44],[18,5,.36],[30,12,.4]],([at,length,force]) => each(t,pitch => k.add('epiano',b.at+at,pitch,length,force)))
      if (b.level===1) each([0,24],at => k.add('kick',b.at+at,0,0,.5))
      else {
        each(b.level===3 ? [0,18,24,42] : [0,18,24],at => k.add('kick',b.at+at,0,0,at%24 ? .6 : 1))
        each([12,36],at => k.add('snare',b.at+at,0,0,.6))
        for (let i=0; i<(b.level===3 ? 16 : 8); i++) k.add('hat',b.at+i*(b.level===3 ? 3 : 6),0,0,i%2 ? .12 : .22)
        if (b.fill) each([[36,.3],[39,.36],[42,.44],[45,.52]],([at,force]) => k.add('snare',b.at+at,0,0,force))
      }
      if (b.level===3) each([[6,4,.44],[18,9,.54]],([at,length,force]) => each(k.voicing(b.chord,62,3),pitch => k.add('brass',b.at+at,pitch,length,force)))
      if (b.fresh) {
        rounds(b.level===3 ? .5 : .34,b.level===3 ? 3 : 1)
        if (b.level>=2) k.add('crash',b.at,0,0,.32)
      }
    }
  },

  // A pocket watch that never stops. Harp and celesta turn like its wheels.
  fmab:{
    kit:'fmab', gain:1.53, speed:1.5, bpm:86, bar:48, beat:12, root:60, scale:'minor', reach:[0,14], intro:2, tail:4.6, room:2.3,
    plan:{1:[4,3,4,2],2:[4,5,4,3],3:[5,4,6,3]}, home:'Cm', open:'G7', turn:'G7',
    lead:{1:[['celesta',12,1]],2:[['celesta',12,.8],['viol',0,.7]],3:[['viol',0,1],['celesta',12,.6]]},
    parts:{
      A:{chords:'Cm Ab Eb Bb Cm Ab Fm G', tune:['0/4 24/7 36/8 12/4 18/6 42/7','0/9 36/7 24/8 12/9 18/9 42/6','0/6 24/9 36/10 12/6 18/8 42/9','0/10 36/8 24/9 12/10 18/10 42/7','0/9 24/11 36/9 12/9 18/10 42/8','0/12 36/9 24/11 12/12 18/12 42/10','0/10 36/7 24/9 12/10 18/10 42/8','0/8 24/6 36/4 12/8 18/7 42/6']},
      B:{chords:'Ab Bb Gm Cm Ab Bb Eb G7', tune:['0/9 24/12 36/11 12/9 18/11 42/10','0/10 24/13 36/12 12/10 18/12 42/11','0/11 24/8 36/6 12/11 18/9 42/6','0/7 24/9 36/8 12/7 18/8 42/7','0/9 24/12 36/11 12/9 18/11 42/10','0/10 24/13 36/14 12/10 18/12 42/14','0/13 24/11 36/9 12/13 18/12 42/10','0/11 24/10 36/8 12/11 18/11 42/6']},
      C:{chords:'Fm Cm Ab Eb Fm Cm Ab G7', tune:['0/5 24/3 36/4 12/5 18/4 42/3','0/4 24/2 36/0 12/4 18/3 42/1','0/5 24/7 36/5 12/5 18/6 42/6','0/6 24/4 36/2 12/6 18/5 42/3','0/7 24/10 36/9 12/7 18/8 42/8','0/9 36/7 24/8 12/9 18/9 42/6','0/7 24/5 36/7 12/7 18/6 42/7','0/8 24/6 36/8 12/8 18/7 42/6']}
    },
    band(b, k) {
      const low = k.bass(b.chord,43), t = k.voicing(b.chord,60,3)
      each([0,12,24,36],(at,i) => k.add(i%2 ? 'tock' : 'tick',b.at+at,0,0,b.level===3 ? .2 : .34))
      k.add('harp',b.at,low,44,.9)
      if (b.last) {
        strum(k,'harp',[...t,...t.map(pitch => pitch+12)],b.at+3,44,.46,2.2)
        k.add('deep',b.at,k.bass(b.chord,36),46,.5)
        each(k.voicing(b.chord,64,3),pitch => k.add('choir',b.at,pitch,46,.3))
        return
      }
      const wheel = b.level===3 ? [null,t[0],t[1],t[2],t[0]+12,t[1]+12,t[2]+12,t[1]+12,t[0]+12,t[1]+12,t[0]+12,t[2],t[1],t[2],t[1],t[0]] : [null,t[0],t[1],t[2],t[0]+12,t[2],t[1],t[2]]
      wheel.forEach((pitch,i) => pitch && k.add('harp',b.at+i*48/wheel.length,pitch,16,(b.level===3 ? .28 : .34)*(i%4 ? 1 : 1.25)))
      if (b.intro) {
        if (b.slot===0) k.add('spark',b.at,0,0,.3)
        return
      }
      if (b.level>=2) {
        k.add('deep',b.at,k.bass(b.chord,36),47,.55)
        k.add('timp',b.at,k.bass(b.chord,41),30,.6)
        if (b.fill) for (let i=0; i<8; i++) k.add('timp',b.at+36+i*1.5,k.fifth(b.chord,41),3,.12+i*.05)
      }
      if (b.level===3) {
        each(k.voicing(b.chord,64,3),pitch => k.add('choir',b.at,pitch,47,.44))
        if (!b.fill) k.add('timp',b.at+36,k.fifth(b.chord,41),10,.36)
      }
      if (b.fresh) {
        k.add('hands',b.at-5,0,0,.36)
        k.add('spark',b.at,0,0,b.level===3 ? .5 : .3)
      }
    }
  },

  // The sound of an old game console: two pulse waves, one triangle and a bit of noise.
  pickmeup:{
    kit:'pickmeup', gain:1.08, speed:2.5, bpm:140, bar:48, beat:12, root:60, scale:'major', reach:[2,15], intro:2, tail:3.6, room:1, echo:9,
    plan:{1:[4,4,5,3],2:[6,5,6,4],3:[6,5,6,5]}, home:'C', open:'G7sus4', turn:'G7',
    lead:{1:[['square',0,.9]],2:[['square',0,1]],3:[['square',0,1],['pulse',12,.5]]},
    parts:{
      A:{chords:'F G Em Am F G C C7', tune:['0/5 18/7 36/7 12/5 30/8 42/6','0/6 18/8 36/8 12/6 30/9 42/7','0/9 18/6 36/4 12/8 30/5 42/4','0/5 18/7 36/9 12/6 30/8 42/9','0/10 18/7 36/5 12/9 30/7 42/6','0/8 18/6 36/4 12/7 30/6 42/5','0/7 18/9 36/11 12/8 30/10 42/9','0/7 18/4 36/6 12/7 30/5 42/6']},
      B:{chords:'F G E7 Am F G C G', tune:['0/12 18/10 36/12 12/12 30/11 42/11','0/13 18/11 36/13 12/13 30/12 42/12','0/9 18/11 36/13 12/9 30/12 42/13','0/14 18/12 36/9 12/13 30/11 42/10','0/10 18/12 36/10 12/10 30/11 42/9','0/11 18/13 36/11 12/11 30/12 42/10','0/9 18/11 36/14 12/10 30/12 42/13','0/13 18/11 36/8 12/12 30/11 42/9']},
      C:{chords:'Am F C G Am F Dm G', tune:['0/5 18/7 36/5 12/5 30/6 42/4','0/3 18/5 36/7 12/3 30/6 42/6','0/4 18/7 36/9 12/4 30/8 42/7','0/8 18/6 36/4 12/7 30/5 42/6','0/9 18/7 36/5 12/8 30/6 42/7','0/10 18/7 36/5 12/9 30/6 42/7','0/8 18/10 36/12 12/9 30/11 42/11','0/11 18/8 36/6 12/10 30/7 42/8']}
    },
    band(b, k) {
      const low = k.bass(b.chord,40), t = k.voicing(b.chord,67,3), up = [t[0],t[1],t[2],t[0]+12]
      if (b.last) {
        for (let i=0; i<12; i++) k.add('arp',b.at+i*3,up[i%4]+(i>7 ? 12 : 0),3,.5-i*.02)
        k.add('tri',b.at,low,40,1)
        k.add('kick',b.at,0,0,.9)
        each(k.voicing(b.chord,62,3),pitch => k.add('pad',b.at,pitch,46,.6))
        return
      }
      for (let i=0; i<8; i++) k.add('tri',b.at+i*6,i===6 ? k.fifth(b.chord,40) : i%4===2 ? low+12 : low,5,i%2 && b.level<2 ? 0 : i%2 ? .7 : 1)
      const quick = b.level>=2
      if (quick || b.intro) each(k.voicing(b.chord,62,3),pitch => k.add('pad',b.at,pitch,47,b.level===3 ? .6 : .44))
      for (let i=0; i<(quick ? 16 : 8); i++) k.add('arp',b.at+i*(quick ? 3 : 6),up[quick ? i%4 : [0,2,1,3,2,1,3,2][i]],quick ? 2.6 : 5,i%4 ? .3 : .4)
      if (b.intro) {
        if (b.slot===0) k.add('bonus',b.at,0,0,.5)
        return
      }
      each(b.level===3 ? [0,18,24,30] : b.level===2 ? [0,18,24] : [0,24],at => k.add('kick',b.at+at,0,0,b.level===1 ? .6 : 1))
      each([12,36],at => k.add('snare',b.at+at,0,0,b.level===1 ? .3 : .6))
      if (quick) for (let i=0; i<(b.level===3 ? 16 : 8); i++) k.add('hat',b.at+i*(b.level===3 ? 3 : 6),0,0,i%2 ? .14 : .24)
      if (b.fill && quick) each([[39,.4],[42,.5],[45,.6]],([at,force]) => k.add('snare',b.at+at,0,0,force))
      if (b.fresh) k.add('bonus',b.at,0,0,b.level===3 ? .6 : .4)
    }
  },

  // An evening at the forge: lute and recorder, and the hammer falls on two and four.
  overgeared:{
    kit:'overgeared', gain:1.19, speed:1.8, bpm:100, bar:48, beat:12, root:62, scale:'dorian', reach:[-3,12], intro:2, tail:4, room:1.9,
    plan:{1:[4,3,4,2],2:[5,4,6,3],3:[6,5,6,4]}, home:'Dm', open:'C', turn:'C',
    lead:{1:[['recorder',12,1]],2:[['recorder',12,1],['mando',0,.5]],3:[['fiddle',0,1],['recorder',12,.7],['mando',0,.4]]},
    parts:{
      A:{chords:'Dm C Dm G Dm F C Dm', tune:['0/4 24/2 36/0 12/4 18/3 42/1','0/1 24/3 36/1 12/1 18/2 42/2','0/4 24/7 36/4 12/4 18/5 42/5','0/5 24/3 36/5 12/4 18/4 42/6','0/7 24/4 36/2 12/7 18/6 42/3','0/6 24/2 36/4 12/4 18/3 42/3','0/3 24/1 36/-1 12/2 18/2 42/0','0/0 24/4 36/0 12/0 18/2 42/2']},
      B:{chords:'F C G Dm F C Am C', tune:['0/9 24/6 36/4 12/8 18/7 42/5','0/8 24/3 36/6 12/7 18/6 42/4','0/5 24/7 36/5 12/6 18/6 42/4','0/4 24/7 36/4 12/5 18/6 42/5','0/9 24/6 36/4 12/8 18/7 42/5','0/8 24/10 36/8 12/8 18/9 42/7','0/11 24/8 36/6 12/10 18/9 42/7','0/10 24/8 36/6 12/10 18/9 42/3']},
      C:{chords:'Am Dm G C Am Dm G C', tune:['0/4 24/1 36/-1 12/4 18/2 42/0','0/0 24/4 36/2 12/1 18/2 42/3','0/3 24/5 36/7 12/4 18/4 42/6','0/6 24/3 36/1 12/6 18/4 42/2','0/6 24/4 36/8 12/6 18/5 42/7','0/7 24/4 36/2 12/7 18/6 42/3','0/3 24/7 36/5 12/4 18/5 42/6','0/6 24/3 36/1 12/5 18/4 42/-1']}
    },
    band(b, k) {
      const low = k.bass(b.chord,43), t = k.voicing(b.chord,60,3)
      // The bow lies on two strings all evening, D and A.
      if (!b.last) {
        k.add('drone',b.at,50,48,.5)
        k.add('drone',b.at,57,48,.34)
      }
      k.add('lute',b.at,low,40,.9)
      if (b.last) {
        strum(k,'lute',[...t,t[0]+12],b.at+2,44,.5,1.8)
        k.add('drum',b.at,0,0,.6)
        k.add('anvil',b.at+24,0,0,.4)
        return
      }
      strum(k,'lute',t,b.at+12,12,.42,.6)
      k.add('lute',b.at+18,t[1],8,.28)
      k.add('lute',b.at+24,k.fifth(b.chord,43),18,.62)
      strum(k,'lute',t,b.at+36,10,.4,-.6)
      k.add('lute',b.at+42,t[2],6,.26)
      if (b.intro) {
        if (b.slot===0) k.add('bellows',b.at,0,0,.6)
        else each([12,36],at => k.add('anvil',b.at+at,0,0,.36))
        return
      }
      if (b.level===1) k.add('drum',b.at,0,0,.42)
      else {
        each([[0,.75],[18,.32],[24,.55],[42,.26]],([at,force]) => k.add('drum',b.at+at,0,0,force))
        each([12,36],at => k.add('anvil',b.at+at,0,0,.36))
        for (let i=0; i<8; i++) k.add('tamb',b.at+i*6,0,0,i%4===2 ? .34 : b.level===3 ? .15 : i%2 ? 0 : .1)
        if (b.fill) each([[30,.3],[36,.5],[39,.36],[42,.46],[45,.56]],([at,force]) => k.add('drum',b.at+at,0,0,force))
      }
      if (b.level===3 && b.slot%2) k.add('anvil',b.at+42,0,0,.24)
      if (b.fresh) k.add('quench',b.at,0,0,b.level===3 ? .5 : .36)
    }
  },

  // Floodlight and an empty pitch at night. The stands fill up when your favourite arcs begin.
  bluelock:{
    kit:'bluelock', gain:1, speed:2.5, bpm:128, bar:48, beat:12, root:65, scale:'minor', reach:[-3,12], intro:2, tail:4, room:1.7, echo:9, pump:.62,
    plan:{1:[4,3,4,3],2:[5,4,6,4],3:[6,5,6,5]}, home:'Fm', open:'C7sus4', turn:'C7',
    lead:{1:[['lead',0,.8]],2:[['lead',0,1]],3:[['lead',0,1],['lead',12,.42]]},
    parts:{
      A:{chords:'Fm Db Ab Eb Fm Db Ab Eb', tune:['0/4 18/7 36/4 27/6 9/4 42/2','0/5 18/7 36/5 27/6 9/5 42/4','0/4 18/9 36/6 27/8 9/4 42/4','0/3 18/6 36/3 27/4 9/3 42/1',
        '0/7 18/9 36/7 27/8 9/7 42/4','0/5 18/7 36/7 27/9 9/5 42/5','0/4 18/6 36/9 27/7 9/4 42/6','0/8 18/6 36/3 27/5 9/8 42/3']},
      B:{chords:'Db Eb Cm Fm Db Eb Ab C7', tune:['0/9 18/7 36/9 27/8 9/9 42/10','0/10 18/8 36/10 27/9 9/10 42/8','0/11 18/8 36/6 27/7 9/11 42/8','0/7 18/9 36/7 27/8 9/7 42/6',
        '0/9 18/7 36/9 27/8 9/9 42/10','0/10 18/8 36/8 27/6 9/10 42/10','0/11 18/9 36/6 27/8 9/11 42/4','0/8 18/10 36/8 27/9 9/8 42/6']},
      C:{chords:'Bbm Fm Db Eb Bbm Fm Db C7', tune:['0/5 24/3 36/4 12/5 6/4 42/3','0/4 24/2 36/0 12/4 6/3 30/1','0/0 24/2 36/5 12/1 18/2 42/4','0/3 24/1 36/3 12/2 18/1 42/4',
        '0/5 24/7 36/5 12/6 18/7 42/6','0/9 24/7 36/4 12/8 18/8 30/6','0/5 24/7 36/9 12/6 18/7 42/8','0/8 24/6 36/4 12/8 18/7 30/5']}
    },
    band(b, k) {
      const low = k.bass(b.chord,33), t = k.voicing(b.chord,68,3), arp = [t[0],t[1],t[2],t[1],t[0]+12,t[2],t[1],t[2]], pad = k.voicing(b.chord,60,3)
      if (b.last) {
        each(pad,pitch => k.add('super',b.at,pitch,46,.6))
        k.add('sub',b.at,low,40,.8)
        k.add('kick',b.at,0,0,1)
        k.add('crash',b.at,0,0,.35)
        return
      }
      each(pad,pitch => k.add('super',b.at,pitch,47,b.level===3 ? .6 : b.level ? .44 : .36))
      for (let i=0; i<16; i++) if (b.level===3 ? i%4 : i%2===0) k.add('blip',b.at+i*3,arp[Math.floor(b.level===3 ? i : i/2)%8],3,.2+(i%8===2 ? .1 : 0))
      if (b.intro) {
        if (b.slot===0) {
          k.add('crowd',b.at,0,0,.6)
          k.add('pfiff',b.at+18,0,0,.2)
        } else k.add('riser',b.at,0,0,.3)
        return
      }
      const drop = b.next===3 && b.level<3 && b.fill
      if (b.level===1) {
        each([0,30],at => k.add('sub',b.at+at,low,at ? 14 : 22,.7))
        each([0,30],at => k.add('kick',b.at+at,0,0,at ? .5 : .8))
        k.add('clap',b.at+24,0,0,.3)
      } else {
        each([6,18,30,42],at => k.add('sub',b.at+at,low,6,.95))
        each(drop ? [0,12,24] : [0,12,24,36],at => k.add('kick',b.at+at,0,0,1))
        each([12,36],at => k.add('clap',b.at+at,0,0,.5))
        each([6,18,30,42],at => k.add('open',b.at+at,0,0,.3))
      }
      if (b.level===3) for (let i=0; i<16; i++) k.add('hat',b.at+i*3,0,0,i%4===2 ? 0 : i%2 ? .1 : .18)
      if (drop) k.add('riser',b.at,0,0,.42)
      if (b.fill && b.level>=2) for (let i=0; i<4; i++) k.add('snare',b.at+36+i*3,0,0,.2+i*.08)
      if (b.level>b.before && b.level>=2) k.add('crash',b.at,0,0,.4)
      if (b.fresh) k.add('crowd',b.at,0,0,b.level===3 ? .75 : .4)
    }
  }
}

// For everything that is new: a warm evening in five keys and four moods, with one of three
// instruments. Which one it gets depends on its name, so it always stays the same.
const evenings = [
  {A:{chords:'Fmaj7 G Em7 Am7', tune:['0/9 24/7 32/8 12/9 20/8 44/7','0/8 24/6 32/4 12/8 20/7 44/5','0/6 24/9 32/8 12/4 20/6 44/7','0/7 24/5 32/4 12/7 20/6 44/5']},
    B:{chords:'Fmaj7 G C Am7', tune:['0/10 24/12 32/11 12/9 20/10 44/9','0/11 24/8 32/9 12/11 20/10 44/8','0/9 24/11 32/9 12/7 20/8 44/7','0/7 24/9 32/5 12/7 20/8 44/4']},
    C:{chords:'Dm7 Em7 Fmaj7 G', tune:['0/5 24/3 32/4 12/5 20/4 44/3','0/4 24/6 32/7 12/4 20/5 44/6','0/7 24/5 32/7 12/7 20/6 44/8','0/8 24/6 32/4 12/8 20/7 44/6']}},
  {A:{chords:'Am7 Fmaj7 C G', tune:['0/5 24/9 32/8 12/7 20/7 44/7','0/9 24/7 32/5 12/8 20/7 44/6','0/7 24/4 32/7 12/5 20/4 44/8','0/6 24/8 32/6 12/7 20/8 44/4']},
    B:{chords:'Fmaj7 C G Am7', tune:['0/12 24/10 32/9 12/12 20/11 44/7','0/9 24/11 32/9 12/9 20/10 44/8','0/8 24/6 32/8 12/8 20/7 44/11','0/9 24/7 32/5 12/9 20/8 44/7']},
    C:{chords:'Dm7 Am7 Fmaj7 G', tune:['0/3 24/5 32/7 12/3 20/4 44/5','0/4 24/2 32/5 12/4 20/3 44/4','0/5 24/7 32/9 12/5 20/6 44/7','0/8 24/4 32/6 12/7 20/6 44/8']}},
  {A:{chords:'C Em7 Fmaj7 G', tune:['0/4 24/7 32/9 12/4 20/5 44/8','0/6 24/4 32/6 12/8 20/7 44/4','0/5 24/7 32/9 12/5 20/6 44/7','0/8 24/6 32/4 12/8 20/7 44/6']},
    B:{chords:'Am7 Em7 Fmaj7 G', tune:['0/9 24/12 32/11 12/9 20/10 44/9','0/11 24/8 32/6 12/11 20/9 44/8','0/7 24/9 32/12 12/7 20/8 44/11','0/11 24/8 32/11 12/10 20/9 44/13']},
    C:{chords:'Fmaj7 Em7 Dm7 G', tune:['0/7 24/5 32/9 12/7 20/6 44/7','0/6 24/4 32/8 12/6 20/5 44/6','0/5 24/3 32/7 12/5 20/4 44/5','0/4 24/6 32/8 12/4 20/5 44/8']}},
  {A:{chords:'Dm7 G C Am7', tune:['0/5 24/8 32/7 12/5 20/7 44/5','0/6 24/8 32/9 12/6 20/7 44/8','0/9 24/7 32/4 12/9 20/8 44/5','0/7 24/9 32/7 12/5 20/7 44/4']},
    B:{chords:'Fmaj7 Em7 Am7 G', tune:['0/12 24/9 32/10 12/12 20/11 44/9','0/11 24/9 32/8 12/11 20/10 44/6','0/9 24/12 32/11 12/9 20/8 44/9','0/8 24/11 32/13 12/8 20/9 44/11']},
    C:{chords:'Am7 G Fmaj7 Em7', tune:['0/7 24/5 32/9 12/7 20/6 44/7','0/8 24/6 32/4 12/8 20/7 44/6','0/5 24/7 32/5 12/5 20/6 44/4','0/4 24/6 32/4 12/2 20/4 44/6']}}
]
const names = ['C','Db','D','Eb','E','F','F#','G','Ab','A','Bb','B'], places = {C:0,D:2,E:4,F:5,G:7,A:9,B:11}
const moved = (chords, by) => chords.replace(/[A-G][#b]?/g,note => names[(places[note[0]]+(note[1]==='#' ? 1 : note[1]==='b' ? -1 : 0)+by+12)%12])
const evening = {
  kit:'evening', gain:1.46, speed:1.7, bar:48, beat:12, scale:'major', reach:[1,14], intro:2, tail:3.6, room:1.8, echo:12,
  plan:{1:[4,3,4,2],2:[5,4,5,3],3:[6,5,6,4]},
  band(b, k) {
    const low = k.bass(b.chord,36), t = k.voicing(b.chord,60,4)
    each(t,(pitch,i) => {
      k.add('keys',b.at+i*.6,pitch,b.last ? 46 : 27,.42)
      if (!b.last) k.add('keys',b.at+32+i*.4,pitch,13,.26)
    })
    k.add('bass',b.at,low,b.last ? 44 : 17,.9)
    if (!b.last) {
      k.add('bass',b.at+20,low,10,.6)
      k.add('bass',b.at+36,k.fifth(b.chord,36),11,.62)
    }
    if (b.last) return
    if (b.level>=2) {
      each([[0,.9],[20,.6],[32,.34]],([at,force]) => k.add('kick',b.at+at,0,0,force))
      each([12,36],at => k.add('brush',b.at+at,0,0,.36))
    } else if (!b.intro) each([12,36],at => k.add('rim',b.at+at,0,0,.2))
    if (!b.intro) each(b.level===3 ? [0,8,12,20,24,32,36,44] : [8,20,32,44],at => k.add('shaker',b.at+at,0,0,at%12 ? .2 : .11))
    if (b.level===3) each(k.voicing(b.chord,62,3),pitch => k.add('strings',b.at,pitch,48,.3))
    if (b.fresh) k.add('chimes',b.at-6,0,0,.22)
  }
}
const made = new Map()
function newcomer(show) {
  const seed = show.name ?? show.id
  if (!made.has(seed)) {
    const roll = dice('Tonspur '+seed), by = [-3,-1,0,2,4][Math.floor(roll()*5)], mood = evenings[Math.floor(roll()*evenings.length)]
    const voice = ['kalimba','vibes','kalimba'][Math.floor(roll()*3)]
    made.set(seed,{...evening, root:60+by, bpm:[84,89,94][Math.floor(roll()*3)], home:moved('Cmaj7',by), open:moved('G7sus4',by), turn:moved('G7',by),
      parts:Object.fromEntries(Object.entries(mood).map(([part,{chords,tune}]) => [part,{chords:moved(chords,by),tune}])),
      lead:{1:[[voice,0,1]],2:[[voice,0,1]],3:[[voice,0,1],[voice==='vibes' ? 'kalimba' : 'vibes',0,.4]]}})
  }
  return made.get(seed)
}
export const styleOf = show => styles[show.kind] ?? newcomer(show)
