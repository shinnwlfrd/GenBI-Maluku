const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const source = fs.readFileSync(`${__dirname}/code.js`, 'utf8');
const linkSource = source.slice(source.indexOf('async function link('), source.indexOf('async function run('));
const context = {};
vm.runInNewContext(`${linkSource}; this.link = link`, context);

(async () => {
  const existing = { trigger: { type: 'ON_CLICK' }, actions: [{ type: 'URL', url: 'https://example.com' }] };
  const node = {
    name: 'test',
    reactions: [existing],
    async setReactionsAsync(reactions) { this.reactions = reactions; },
  };
  await context.link(node, 'MOUSE_ENTER', { id: 'target' });
  assert.equal(node.reactions.length, 2);
  assert.equal(node.reactions[0], existing);
  assert.equal(node.reactions[1].actions[0].destinationId, 'target');
  await context.link(node, 'MOUSE_ENTER', { id: 'target' });
  assert.equal(node.reactions.length, 2);
  await assert.rejects(context.link(node, 'MOUSE_ENTER', { id: 'other' }), /MOUSE_ENTER/);
  assert.equal(node.reactions.length, 2);
})().catch((error) => { console.error(error); process.exitCode = 1; });
