import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';

describe('voice chat controls', () => {
  it('uses continuous recognition with interim results and listening status', () => {
    const src = readFileSync('src/components/chat/voice-chat-controls.tsx', 'utf8');
    assert.ok(src.includes('rec.interimResults = true'));
    assert.ok(src.includes('rec.continuous = true'));
    assert.ok(src.includes('processSpeechRecognitionResultEvent'));
    assert.ok(src.includes('voice-listening-status'));
    assert.ok(src.includes('voiceListeningLabel'));
    assert.ok(!src.includes('onTranscript'));
  });
});