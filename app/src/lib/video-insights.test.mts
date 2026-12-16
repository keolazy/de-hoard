import assert from 'node:assert/strict';
import test from 'node:test';
import { buildInterestOverview, readVideoInsights } from './video-insights.ts';
import { parsePipelineResult } from './pipeline-result.ts';
const result = { summary: 'A small business experiment.', intent_tag_id: 'side-business', next_action: 'List one customer problem.', next_action_type: 'create', suggested_actions: ['List one customer problem.', 'Write a question to test it.'], interest_tag_ids: ['side-business', 'learning-skill'] };
test('summary preserves bounded action bullets and multiple interests in one response', () => {
  assert.deepEqual(parsePipelineResult(JSON.stringify(result)), result);
  for (const change of [{suggested_actions: []}, {suggested_actions: ['x'.repeat(401), 'b']}, {interest_tag_ids: ['unknown']}, {interest_tag_ids: ['learning-skill']}]) assert.throws(() => parsePipelineResult(JSON.stringify({...result,...change})));
});
test('overlap counts each real processed URL once per interest and retains completed saves', () => {
  const a = {status:'ready',is_starter:false, source_url:'https://www.instagram.com/reel/a/',intent_tag_id:'side-business',interest_tag_ids:['side-business','learning-skill','side-business']};
  const overview = buildInterestOverview([a, {...a}, {...a,source_url:'https://www.instagram.com/reel/b/',action_status:'done'}, {...a,status:'error',source_url:'bad'}, {...a,is_starter:true,source_url:'starter'}, {...a,source_url:'https://www.instagram.com/reel/c/',intent_tag_id:'home-life',interest_tag_ids:undefined}]);
  assert.equal(overview.total,3);
  assert.equal(overview.interests.find(i=>i.id==='side-business')?.count,2);
  assert.equal(overview.interests.find(i=>i.id==='learning-skill')?.count,2);
  assert.equal(overview.interests.find(i=>i.id==='home-life')?.count,1);
});
test('stored insights are bounded and legacy speech remains readable without invented actions', () => {
  const raw = JSON.stringify({schemaVersion:1,kind:'video_transcript',insights:result});
  assert.deepEqual(readVideoInsights(raw),{suggested_actions:result.suggested_actions,interest_tag_ids:result.interest_tag_ids});
  assert.deepEqual(readVideoInsights('old caption'),{});
  assert.deepEqual(readVideoInsights(JSON.stringify({schemaVersion:1,kind:'video_transcript',insights:{...result,suggested_actions:['x'.repeat(401)]}})),{});
});
