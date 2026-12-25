// Your part in the band. While you play along the tune is yours: as long as you are in the flow it
// is played in time, so it sounds as it should. A note that you miss breaks off, and from then on
// the tune is silent until your next hit. The groups of notes come from rules.js.
export class Voice {
  constructor({groups, owner}, player) {
    Object.assign(this,{groups,owner,player,flow:true})
  }
  // The band may still be on its way when a round is chosen.
  get band() { return this.player.band }

  // The band wants to play a note of the tune in a moment, at this time of its clock.
  lead(event, at) {
    const group = this.groups[this.owner[event.note]]
    // What lies before your first note plays by itself.
    if (!group) this.band.hit(event,at)
    else if (group.state==='hit' || this.flow && !group.state) this.plan(group,event,at)
    else if (!group.state) (group.waits ??= []).push([event,at])
  }
  plan(group, event, at) {
    (group.tones ??= []).push([this.band.hit(event,at),event,at])
  }

  // This group and all after it whose notes the band knows already
  soon({index}) {
    const {groups} = this, list = [groups[index]]
    for (let i=index+1; groups[i] && (groups[i].state || groups[i].tones || groups[i].waits); i++) list.push(groups[i])
    return list
  }

  hit(group) {
    const now = this.band.context.currentTime
    group.state = 'hit'
    this.flow = true
    for (const other of this.soon(group)) {
      // Your own note comes at once if you are late, and exactly in time if you are early.
      for (const [event,at] of other.waits ?? []) if (at>now || event.note===group.note) this.plan(other,event,Math.max(at,now+.003))
      other.waits = null
    }
  }
  lose(group) {
    // Of two notes at once one is enough to be heard.
    if (group.state || group.gems.some(({state}) => state!=='missed')) return
    group.state = 'lost'
    this.flow = false
    for (const other of this.soon(group)) if (other.state!=='hit') {
      if (other!==group && other.tones) other.waits = other.tones.map(([,event,at]) => [event,at])
      this.hush(other)
    }
  }
  // You let go of a long note.
  leave(group) {
    if (!group.gems.some(({state}) => state==='held')) this.hush(group)
  }
  hush(group) {
    for (const [stop] of group.tones ?? []) stop?.()
    group.tones = null
  }
  // The band has stopped and will ask for its notes again.
  rest() {
    for (const group of this.groups) group.tones = group.waits = null
  }
}
