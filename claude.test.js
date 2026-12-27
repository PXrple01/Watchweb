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
