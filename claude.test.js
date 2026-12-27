import test from 'node:test'
import assert from 'node:assert/strict'
import { rewrite } from './claude.js'

test('Claude receives only the selected captions and uses the key as a header', async () => {
  const lines = await rewrite('test-secret',['Safe'],'German',undefined,async (url,options)=>{
    assert.equal(url,'https://api.anthropic.com/v1/messages')
    assert.equal(JSON.parse(options.body).model,'claude-sonnet-4-6')
    assert.equal(options.headers['x-api-key'],'test-secret')
    assert.ok(!options.body.includes('test-secret'))
    assert.equal(JSON.parse(options.body).messages[0].content,'["Safe"]')
    return Response.json({stop_reason:'end_turn',content:[{text:'["Sicher"]'}]})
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
