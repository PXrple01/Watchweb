import test from 'node:test'
import assert from 'node:assert/strict'
import { ask, rewrite } from './claude.js'

test('Claude receives only the selected captions and uses the key as a header', async () => {
  const lines = await rewrite('test-secret',['Safe'],'German',undefined,async (url,options)=>{
    assert.equal(url,'https://api.anthropic.com/v1/messages')
    assert.equal(JSON.parse(options.body).model,'claude-sonnet-5-6')
    assert.equal(JSON.parse(options.body).output_config.effort,'low')
    assert.equal(options.headers['x-api-key'],'test-secret')
    assert.ok(!options.body.includes('test-secret'))
    assert.equal(JSON.parse(options.body).messages[0].content,'["Safe"]')
    return Response.json({stop_reason:'end_turn',content:[{type:'thinking',signature:'opaque'},{type:'text',text:'["Sicher"]'}]})
  })
  assert.deepEqual(lines,['Sicher'])
})

test('Claude rejects mismatched captions and failed authentication', async () => {
  for (const response of [new Response(null,{status:401}),Response.json({stop_reason:'end_turn',content:[{text:'[]'}]})]) {
    await assert.rejects(rewrite('test',['One'],'English',undefined,async()=>response))
  }
})

test('picture selection stays within the matching episode', async () => {
  const sheet = {rows:[1],pairs:{1:[0,2]},data:'preview'}
  const lines = await rewrite('test',['One','Two'],'English',undefined,async (url,options)=>{
    const parts = JSON.parse(options.body).messages[0].content
    assert.equal(parts[0].source.data,'preview')
    return Response.json({stop_reason:'end_turn',content:[{text:'[["First",0],["Second",1]]'}]})
  },sheet)
  assert.deepEqual(lines,['First','Second'])
  assert.deepEqual(sheet.pairs,{1:2})
})

test('Claude can return JSON inside a Markdown code block',async ()=>{
  const text = '\x60\x60\x60json\n["Safe"]\n\x60\x60\x60'
  const result = await rewrite('test',['One'],'English',undefined,async()=>Response.json({stop_reason:'end_turn',content:[{text}]}))
  assert.deepEqual(result,['Safe'])
})

test('insufficient API credits are distinguished from invalid requests',async ()=>{
  const response = Response.json({error:{message:'Your credit balance is too low'}},{status:400})
  await assert.rejects(rewrite('test',['One'],'English',undefined,async()=>response),/billing/)
})

test('follow-ups use a bounded conversation, no images and a plain-text answer', async () => {
  const turns = Array.from({length:10},(_,i)=>({role:i%2 ? 'assistant' : 'user',content:String(i)}))
  const notes = {through:'Chapter 8',focus:'Now',facts:[['Chapter 2','Earlier']]}
  const answer = await ask('secret',notes,turns,'Why?','English',undefined,async (url,options)=>{
    const payload = JSON.parse(options.body)
    assert.ok(payload.system.includes(JSON.stringify(notes)))
    assert.ok(!options.body.includes('secret'))
    assert.equal(payload.model,'claude-sonnet-5-6')
    assert.deepEqual(payload.messages,[...turns.slice(2),{role:'user',content:'Why?'}])
    return Response.json({stop_reason:'end_turn',content:[{type:'text',text:'Because.'}]})
  })
  assert.equal(answer,'Because.')
})
