import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  mergeVoiceIntoComposer,
  processSpeechRecognitionResultEvent,
  shouldAutoRestartRecognition,
} from './speech-recognition-session';

function result(transcript: string, isFinal: boolean) {
  return { isFinal, 0: { transcript } };
}

describe('processSpeechRecognitionResultEvent', () => {
  it('concatenates multiple finals from one event', () => {
    let spoken = '';
    const first = processSpeechRecognitionResultEvent(spoken, {
      resultIndex: 0,
      results: [result('hello ', true), result('world', true)],
    });
    spoken = first.spokenFinal;
    assert.equal(spoken, 'hello world');
    assert.equal(first.interim, '');
  });

  it('accumulates finals across events without duplicating prior finals', () => {
    let spoken = '';
    spoken = processSpeechRecognitionResultEvent(spoken, {
      resultIndex: 0,
      results: [result('one', false)],
    }).spokenFinal;
    const second = processSpeechRecognitionResultEvent(spoken, {
      resultIndex: 0,
      results: [result('one', true), result(' two', false)],
    });
    assert.equal(second.spokenFinal, 'one');
    assert.equal(second.interim, 'two');

    const third = processSpeechRecognitionResultEvent(second.spokenFinal, {
      resultIndex: 1,
      results: [result('one', true), result(' two', true), result(' three', false)],
    });
    assert.equal(third.spokenFinal, 'one two');
    assert.equal(third.interim, 'three');
  });

  it('simulates browser auto-end and restart without duplicating session text', () => {
    let spokenFinal = '';
    const basePrefix = 'Existing typed ';

    spokenFinal = processSpeechRecognitionResultEvent(spokenFinal, {
      resultIndex: 0,
      results: [result('first phrase', true)],
    }).spokenFinal;

    assert.equal(
      mergeVoiceIntoComposer(basePrefix, spokenFinal, ''),
      'Existing typed first phrase'
    );

    spokenFinal = processSpeechRecognitionResultEvent(spokenFinal, {
      resultIndex: 0,
      results: [result(' second phrase', true)],
    }).spokenFinal;

    assert.equal(
      mergeVoiceIntoComposer(basePrefix, spokenFinal, ''),
      'Existing typed first phrase second phrase'
    );
    assert.ok(shouldAutoRestartRecognition(false));

    let afterRestartInstanceFinal = spokenFinal;
    const restarted = processSpeechRecognitionResultEvent(afterRestartInstanceFinal, {
      resultIndex: 0,
      results: [result(' after pause', true)],
    });
    assert.equal(restarted.spokenFinal, 'first phrase second phrase after pause');
  });
});

describe('mergeVoiceIntoComposer', () => {
  it('respects maxLength for voice and typed text', () => {
    const merged = mergeVoiceIntoComposer('abc ', 'defghij', '', 8);
    assert.equal(merged, 'abc defg');
  });
});