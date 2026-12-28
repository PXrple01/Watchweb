import { ask, rewrite } from './claude.js'
// One local catalog for everyone. Only the current frame requests its episode still.
import { $, asset, dialog, escape, icon, label, modal, t, titleOf } from './ui.js'
import { isManga } from './tracker.js'
import { cut, reel } from './story.js'

let catalog
function stories() {
  return catalog ??= fetch(asset('data/previously.json')).then(response => {
    if (!response.ok) throw new Error('Missing episode notes')
    return response.json()
  }).catch(() => { catalog = null })
}

export const storyTitle = () => t('Was bisher geschah','Previously on')
const name = (show,ep) => label(show,ep.n)
const control = (key,title,art) => `<button class="story-${key}" aria-label="${title}" title="${title}">${icon(art)}</button>`

// The offer is local to this screen and the last check mark. Only an explicit tap starts playback.
export function setupReplay(show) {
  const item = $('[data-act=previously]'), offer = $('.replay-offer')
  const key = 'kassetto-replay-'+show.id
  let dismissed
  try { dismissed = localStorage.getItem(key) } catch {}
  const dismiss = history => {
    offer.hidden = true
    if (!history.past.length) return
    dismissed = history.latest+'-'+history.past.at(-1).n
    try { localStorage.setItem(key,dismissed) } catch {}
  }
  const start = () => {
    const history = reel(show)
    if (!history.past.length) return
    dismiss(history)
    playStory(show,history)
  }
  $('.replay-start',offer).onclick = start
  $('.replay-hide',offer).onclick = () => dismiss(reel(show))
  function update() {
    const history = reel(show)
    const {past,latest,days,continueAt} = history
    item.hidden = !past.length
    offer.hidden = !past.length || !continueAt || days<3 || dismissed===latest+'-'+past.at(-1).n
    if (!offer.hidden) {
      $('small',offer).textContent = t('Bis ','Through ')+name(show,past.at(-1))+' · '+t(`vor ${days} Tagen`,`${days} days ago`)
    }
  }
  return {start,update}
}

async function playStory(show,history) {
  const manga = isManga(show)
  const motion = matchMedia('(prefers-reduced-motion: reduce)')
  const last = history.past.at(-1), next = history.continueAt
  dialog(storyTitle(),`
    <div class="story-body${manga ? ' reading' : ''}">
      <div class="story-time"><b>${escape(show.name)}</b><span></span></div>
      <div class="story-track" aria-hidden="true"></div>
      <div class="story-view" aria-live="polite">${t('Wird geladen …','Loading …')}</div>
      <div class="story-buttons" hidden>
        <button class="story-end">${t('Überspringen','Skip')}</button>
        ${control('back',t('Zurück','Back'),'arrow-left')}
        ${control('play',t('Abspielen','Play'),'play')}
        ${control('next',t('Weiter','Next'),'arrow-right')}
      </div>
    </div>`, 'story-dialog')
  const root = $('.story-body',modal)
  const active = () => modal.open && root.isConnected
  const notes = await stories()
  if (!active()) return
  const {scenes,place} = cut(show,history,notes?.[show.id])
  const stage = $('.story-view',root), buttons = $('.story-buttons',root)
  const toggle = $('.story-play',root), back = $('.story-back',root), forward = $('.story-next',root)
  const skip = $('.story-end',root), count = $('.story-time span',root)
  let generated, pictures = {}
  const key = sessionKey()
  if (key && scenes.every(scene=>scene.lines)) {
    const controller = new AbortController()
    const cancel = () => controller.abort()
    modal.addEventListener('close',cancel,{once:true})
    const timeout = setTimeout(cancel,45000)
    stage.textContent = t('Claude erstellt deinen Rückblick …','Claude is preparing your recap …')
    const status = document.createElement('div')
    status.className = 'story-source'
    stage.before(status)
    try {
      const captions = scenes.map(scene=>scene.lines[1])
      const language = t('German','English')
      const visual = !manga && sessionStorage.getItem(keyName+'-images')==='yes'
      const id = JSON.stringify([show.id,language,visual,scenes.map(s=>s.ep.n),captions])
      if (!replays.has(id)) {
        const sheet = visual ? await thumbnailPairs(scenes,controller.signal).catch(()=>null) : null
        const lines = await rewrite(key,captions,language,controller.signal,fetch,sheet)
        if (!active()) return
        if (replays.size>=20) replays.delete(replays.keys().next().value)
        replays.set(id,{lines,picks:sheet?.pairs ?? {}})
      }
      generated = replays.get(id).lines
      pictures = replays.get(id).picks
      status.textContent = 'Claude Sonnet 5.6 · '+(Object.keys(pictures).length ? t('Mit Bildauswahl','Image selection') : t('KI-Rückblick','AI recap'))
    } catch (error) {
      status.textContent = problem(error,controller.signal)+' · '+t('Lokaler Rückblick','Local recap')
    } finally {
      clearTimeout(timeout)
      modal.removeEventListener('close',cancel)
    }
    if (!active()) return
  }
  const bar = $('.story-track',root)
  bar.innerHTML = scenes.map(()=>'<i><b></b></i>').join('')
  buttons.hidden = false
  let index = 0, paused = motion.matches || document.hidden, start, fill
  const events = new AbortController(), options = {signal:events.signal}
  function stop() {
    if (fill) {
      fill.onfinish = null
      fill.cancel()
    }
    events.abort()
  }
  modal.addEventListener('close',stop,{once:true,...options})
  document.addEventListener('visibilitychange',() => { if (document.hidden) pause(true) },options)
  motion.addEventListener('change',() => { if (motion.matches) pause(true) },options)
  function pause(on) {
    paused = on
    root.classList.toggle('paused',paused)
    const text = paused ? t('Abspielen','Play') : t('Pause','Pause')
    toggle.title = text
    toggle.setAttribute('aria-label',text)
    toggle.innerHTML = paused ? icon('play') : '<i aria-hidden="true"></i>'
    if (!fill) return
    if (paused) fill.pause()
    else fill.play()
  }
  function showFrame(n) {
    if (!active()) return stop()
    if (fill) {
      fill.onfinish = null
      fill.cancel()
    }
    fill = null
    index = Math.max(0,Math.min(n,scenes.length))
    const end = index===scenes.length
    count.textContent = end ? t('ENDE','END') : String(index+1).padStart(2,'0')+' / '+String(scenes.length).padStart(2,'0')
    bar.hidden = end
    for (const [i,part] of [...bar.children].entries()) part.classList.toggle('passed',i<index)
    back.disabled = !index
    toggle.hidden = forward.hidden = end
    skip.textContent = end ? t('Noch einmal','Replay') : t('Überspringen','Skip')
    root.classList.toggle('finished',end)
    root.scrollTop = 0
    if (end) {
      const topics = [t('Schauplatz','Setting'),t('Ziel','Goal'),t('Leitfrage','Question')]
      const details = place ? t(...place.details) : []
      const versions = [...new Set(scenes.map(({lines})=>lines?.[2]).filter(Boolean))]
      stage.innerHTML = `<div class="story-summary">
        <small>${t('Bis ','Through ')}${name(show,last)}</small>
        <h3>${t('Wo stehen wir gerade?','Where are we now?')}</h3>
        ${details.length ? `<dl>${details.map((line,i)=>`<div><dt>${topics[i]}</dt><dd>${escape(line)}</dd></div>`).join('')}</dl>
          ${place.ep!==last ? `<small>${t('Einordnung ab ','Context from ')}${name(show,place.ep)}</small>` : ''}` :
          `<p>${t('Zuletzt','Last time')} · ${escape(titleOf(last))}</p>`}
        ${next ? `<a class="btn primary" href="${escape(next.url)}" target="_blank" rel="noopener noreferrer">${icon(manga?'book-open':'play')}${t('Weiter mit ','Continue with ')}${name(show,next)}</a>` :
          `<button class="btn primary story-done">${icon('check')}${t('Zurück zur Serie','Back to series')}</button>`}
        ${versions.length ? `<details><summary>${t('Textquellen','Text credits')}</summary>
          ${t('Gekürzt und übersetzt nach Beiträgen auf','Adapted from contributions to')} ${versions.map((v,i)=>`<a target="_blank" rel="noopener noreferrer" href="https://en.wikipedia.org/wiki/Special:PermanentLink/${v}">Wikipedia ${i+1}</a>`).join(', ')} · <a target="_blank" rel="noopener noreferrer" href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a></details>` : ''}
      </div>`
      const done = $('.story-done',stage)
      if (done) done.onclick = () => modal.close()
      return
    }
    const {ep,lines} = scenes[index]
    const body = generated?.[index] ?? (lines ? t(lines[0],lines[1]) : ep.untitled ? t('Bis hierhin hast du gelesen.','This is where you left off.') : titleOf(ep))
    const number = name(show,ep)
    const caption = manga && lines ? t('Bis ','Through ')+number : number
    stage.innerHTML = `<div class="story-frame">
      <div class="story-card"><b>${escape(show.name)}</b><strong>${number}</strong></div>
      <span class="story-sp">${manga ? t('SEITE','PAGE') : '▶ SP'}</span>
    </div><div class="story-copy"><small>${caption}</small><p>${escape(body)}</p></div>`
    const frame = $('.story-frame',stage)
    if (!manga && ep.stills?.length) {
      const img = new Image()
      img.alt = ''
      img.referrerPolicy = 'no-referrer'
      const images = [...ep.stills]
      if (pictures[index]) images.unshift(...images.splice(pictures[index],1))
      let pick = 0
      img.onload = () => {
        if (frame.isConnected) frame.classList.add('still-ready')
      }
      img.onerror = () => {
        if (frame.isConnected && pick<images.length) img.src = images[pick++]
      }
      frame.prepend(img)
      img.src = images[pick++]
    }
    const duration = Math.max(history.limit===3 ? 5000 : 6000,body.length*52)
    fill = bar.children[index].firstChild.animate([{transform:'scaleX(0)'},{transform:'scaleX(1)'}],{duration,fill:'forwards'})
    fill.onfinish = () => { if (!paused) showFrame(index+1) }
    pause(paused)
  }
  const source = $('.story-source',root)
  if (source) {
    const button = document.createElement('button')
    button.className = 'story-ask'
    button.textContent = t('Claude fragen','Ask Claude')
    source.append(button)
    const facts = scenes.map(({ep,lines})=>[name(show,ep),t(lines[0],lines[1])])
    questions(root,button,key,()=>{
      pause(true)
      return {
        through:t('Bis ','Through ')+name(show,last),
        focus:$('.story-copy p',stage)?.textContent ?? $('h3',stage).textContent,
        facts, context:place ? [name(show,place.ep),...t(...place.details)] : []
      }
    },events.signal)
  }
  toggle.onclick = () => pause(!paused)
  forward.onclick = () => showFrame(index+1)
  back.onclick = () => showFrame(index-1)
  skip.onclick = () => showFrame(index===scenes.length ? 0 : scenes.length)
  modal.addEventListener('keydown',event => {
    if (root.hidden || event.target.closest('.story-ask')) return
    if (event.key==='ArrowRight') showFrame(index+1)
    else if (event.key==='ArrowLeft') showFrame(index-1)
    else if (event.code==='Space' && !toggle.hidden && !event.target.closest('.story-buttons')) pause(!paused)
    else return
    event.preventDefault()
  },options)
  stage.onpointerdown = e => {
    if (!e.isPrimary || e.target.closest('a,button,summary')) return
    start = [e.clientX,e.clientY]
    stage.setPointerCapture(e.pointerId)
  }
  stage.onpointercancel = () => { start = null }
  stage.onpointerup = e => {
    if (!e.isPrimary || !start) return
    const dx = e.clientX-start[0], dy = e.clientY-start[1]
    start = null
    if (Math.abs(dx)>40 && Math.abs(dx)>Math.abs(dy)*1.3) showFrame(index+(dx<0 ? 1 : -1))
  }
  showFrame(0)
}

const keyName = 'kassetto-claude-session'
function sessionKey() {
  try { return sessionStorage.getItem(keyName) } catch { return null }
}

export function claudeSettings() {
  const saved = !!sessionKey()
  dialog(t('Claude für Rückblicke','Claude for recaps'),`
    <form class="claude-form">
      <p>${t('Beim Start eines Rückblicks gehen die ausgewählten Handlungstexte direkt an Anthropic. API-Kosten können anfallen. Der Schlüssel wird nur für diese Tabsitzung gespeichert.','Starting a recap sends selected story notes directly to Anthropic. API charges may apply. The key is stored only for this tab session.')}</p>
      <label>${saved ? t('Schlüssel ersetzen','Replace key') : 'Anthropic API Key'}
        <input type="password" autocomplete="off" placeholder="sk-ant-…" required pattern="sk-ant-\\S+">
      </label>
      <label class="image-choice"><input type="checkbox"> ${t('Bildauswahl durch Claude · sendet kleine Vorschaubilder an Anthropic, zusätzliche Kosten möglich','Claude image selection · sends small previews to Anthropic, extra charges may apply')}</label>
      <p role="status">${saved ? t('Claude Sonnet 5.6 ist aktiviert.','Claude Sonnet 5.6 is enabled.') : ''}</p>
      <button class="btn primary">${t('Speichern','Save')}</button>
      ${saved ? `<button class="btn" type="button">${t('Schlüssel löschen','Remove key')}</button>` : ''}
    </form>`)
  const form = $('.claude-form',modal)
  const images = $('.image-choice input',form)
  if (saved) {
    images.checked = sessionStorage.getItem(keyName+'-images')==='yes'
    $('input',form).required = false
  }
  function save(key) {
    try {
      replays.clear()
      sessionStorage.setItem(keyName+'-images',key && images.checked ? 'yes' : 'no')
      if (key) sessionStorage.setItem(keyName,key)
      else sessionStorage.removeItem(keyName)
    } catch {
      $('[role=status]',form).textContent = t('Speicher nicht verfügbar','Storage unavailable')
      return
    }
    form.reset()
    modal.close()
  }
  form.onsubmit = event => {
    event.preventDefault()
    save($('input',form).value.trim() || sessionKey())
  }
  if (saved) $('button[type=button]',form).onclick = () => save(null)
  modal.addEventListener('close',()=>form.reset(),{once:true})
}

// Cache only successful cuts in memory. One compact sheet avoids full-size image requests to Claude.
const replays = new Map()
async function thumbnailPairs(scenes,signal) {
  const pairs = {}, rows = []
  const candidates = scenes.map(()=>[])
  const jobs = scenes.map(async ({ep},i)=>{
    if (ep.stills?.length<2 || !ep.stills) return
    await Promise.all(ep.stills.slice(0,3).map(async (url,j)=>{
      const img = new Image()
      img.crossOrigin = 'anonymous'
      img.referrerPolicy = 'no-referrer'
      img.src = url
      try {
        await img.decode()
        candidates[i][j] = img
      } catch {}
    }))
  })
  await Promise.race([Promise.all(jobs),new Promise(resolve=>setTimeout(resolve,2500))])
  if (signal.aborted) return null
  for (const [i,list] of candidates.entries()) {
    const ready = list.map((_,j)=>j).filter(Number.isInteger)
    if (ready.length<2) continue
    rows.push(i)
    pairs[i] = ready.slice(0,2)
  }
  if (!rows.length) return null
  const canvas = document.createElement('canvas')
  canvas.width = 320
  canvas.height = rows.length*90
  const ctx = canvas.getContext('2d')
  rows.forEach((i,y)=>pairs[i].forEach((j,x)=>ctx.drawImage(candidates[i][j],160*x,90*y,160,90)))
  return {rows,pairs,data:canvas.toDataURL('image/jpeg',.78).split(',')[1]}
}

function problem(error,signal) {
  const reasons = {
    billing:t('API-Guthaben prüfen','Check API credit balance'),
    401:t('API-Schlüssel ungültig','Invalid API key'),
    403:t('API-Zugriff verweigert','API access denied'),
    404:t('Modell nicht verfügbar','Model unavailable'),
    429:t('API-Limit erreicht','API limit reached'),
    529:t('Claude überlastet','Claude overloaded')
  }
  return signal.aborted ? t('Zeitlimit erreicht','Request timed out')
    : Object.hasOwn(reasons,error.message) ? reasons[error.message]
    : /^\d{3}$/.test(error.message) ? 'API '+error.message
    : error instanceof TypeError ? t('Verbindung fehlgeschlagen','Connection failed')
    : t('Antwortformat ungültig','Invalid response format')
}

// One temporary conversation per screening. Returning to the film keeps this exact frame.
function questions(root,button,key,context,signal) {
  const panel = document.createElement('div')
  panel.className = 'story-questions'
  panel.hidden = true
  const prompt = t('Deine Frage zum Rückblick','Ask about this recap')
  panel.innerHTML = `
    <div class="question-top">
      <button type="button">${icon('arrow-left')}${t('Zum Rückblick','Back to recap')}</button>
      <small></small>
    </div>
    <div class="question-log" role="log" aria-label="Claude"></div>
    <div class="question-status" role="status"></div>
    <form>
      <input type="text" aria-label="${prompt}" placeholder="${prompt}" maxlength="800" required autocomplete="off" enterkeyhint="send">
      <button aria-label="${t('Senden','Send')}">${icon('arrow-right')}</button>
    </form>
    <p>${t('Fragen gehen an Anthropic. API-Kosten können anfallen.','Questions go to Anthropic. API charges may apply.')}</p>`
  root.after(panel)
  const log = $('.question-log',panel), status = $('.question-status',panel)
  const form = $('form',panel), input = $('input',form), send = $('button',form)
  const turns = []
  function add(who,text) {
    const row = document.createElement('p')
    row.className = who
    row.textContent = text
    log.append(row)
    log.scrollTop = log.scrollHeight
    return row
  }
  button.onclick = () => {
    const current = context()
    $('small',panel).textContent = current.through
    if (!turns.length && !send.disabled) {
      log.replaceChildren()
      add('quote',current.focus)
    }
    root.hidden = true
    panel.hidden = false
    log.scrollTop = log.scrollHeight
    input.focus()
  }
  function back() {
    panel.hidden = true
    root.hidden = false
    button.focus()
  }
  $('.question-top button',panel).onclick = back
  modal.addEventListener('cancel',e=>{
    if (panel.hidden) return
    e.preventDefault()
    back()
  },{signal})
  form.onsubmit = async e=>{
    e.preventDefault()
    const question = input.value.trim()
    if (!question || send.disabled) return
    const thread = new AbortController()
    const abort = ()=>thread.abort()
    signal.addEventListener('abort',abort,{once:true})
    const timeout = setTimeout(abort,45000)
    send.disabled = input.readOnly = true
    input.value = ''
    const row = add('user',question)
    status.textContent = t('Claude antwortet …','Claude is answering …')
    try {
      const answer = await ask(key,context(),turns,question,t('German','English'),thread.signal)
      if (signal.aborted) return
      turns.push({role:'user',content:question},{role:'assistant',content:answer})
      status.textContent = ''
      add('assistant',answer)
    } catch (error) {
      row.remove()
      input.value = question
      status.textContent = problem(error,thread.signal)
    } finally {
      clearTimeout(timeout)
      signal.removeEventListener('abort',abort)
      send.disabled = input.readOnly = false
    }
  }
  signal.addEventListener('abort',()=>panel.remove(),{once:true})
}
