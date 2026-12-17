import test from 'node:test'; import assert from 'node:assert/strict'; import { readCodes, place } from '../src/data/genius.js';
const T = ['Mercy', 'Stronger', 'Power', 'Heartless'], code = (id, t) => `<div id='rg_embed_link_${id}' class='rg_embed_link' data-song-id='${id}'>Read <a href='https://genius.com/x-lyrics'>“${t}” by Kanye West</a> on Genius</div> <script crossorigin src='//genius.com/songs/${id}/embed.js'></script>`;
test('an Embed code gives its song number and title', () => assert.deepEqual(readCodes(code(70324, 'Mercy')), [{ id: 70324, title: 'Mercy' }]));
test('a code goes to the song it names, even in another box', () => assert.deepEqual(place(readCodes(code(11, 'Stronger')), T, 'Power'), { Stronger: 11 }));
test('several codes at once', () => assert.deepEqual(place(readCodes(code(11, 'Stronger') + '\n' + code(12, 'Heartless')), T, 'Power'), { Stronger: 11, Heartless: 12 }));
test('an unknown title uses the box it was pasted into', () => assert.deepEqual(place(readCodes(code(9, 'Zzz')), T, 'Power'), { Power: 9 }));
test('anything else is refused', () => { assert.deepEqual(readCodes('https://genius.com/Kanye-west-mercy-lyrics'), []); assert.deepEqual(readCodes('<script>alert(1)</script>'), []); });
