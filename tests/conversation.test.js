'use strict';
const assert = require('node:assert/strict');
const { buildGeminiContents } = require('../src/domain/conversation');
const history = buildGeminiContents([
  {role:'assistant',text:'orphaned old answer'},
  {role:'user',text:'first question'},
  {role:'user',text:'retry after timeout'},
  {role:'assistant',text:'answer'},
  {role:'user',text:'follow-up'}
]);
assert.deepEqual(history, [
  {role:'user',parts:[{text:'first question\nretry after timeout'}]},
  {role:'model',parts:[{text:'answer'}]},
  {role:'user',parts:[{text:'follow-up'}]}
]);
assert.equal(buildGeminiContents([{role:'system',text:'ignore'}]).length,0);
assert.ok(buildGeminiContents([{role:'user',text:'x'.repeat(5000)}])[0].parts[0].text.length<=4000);
console.log('Gemini conversation history tests passed');
