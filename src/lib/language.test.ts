import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  detectTextLanguage,
  deriveConversationTitle,
  generateSafeId,
  getTextDirection,
  getTodayDateKey,
  sanitizePreview,
} from './language';
import { DATE_KEY_PATTERN, ID_PATTERN } from './types';

describe('SAHLA AI language and data helpers', () => {
  it('detects Arabic text and sets RTL direction', () => {
    const lang = detectTextLanguage('مرحبا، كيف يمكنك مساعدتي اليوم؟');
    assert.equal(lang, 'ar');
    assert.equal(getTextDirection(lang), 'rtl');
  });

  it('detects French, Spanish, and English text with LTR direction', () => {
    assert.equal(detectTextLanguage('Bonjour, merci pour votre aide avec le projet'), 'fr');
    assert.equal(detectTextLanguage('Hola, gracias por la ayuda con el proyecto'), 'es');
    assert.equal(detectTextLanguage('Hello, please explain how this works with examples'), 'en');
    assert.equal(getTextDirection('en'), 'ltr');
    assert.equal(getTextDirection('fr'), 'ltr');
  });

  it('derives clean bounded conversation titles', () => {
    assert.equal(deriveConversationTitle('   '), 'New Conversation');
    assert.equal(deriveConversationTitle('Plan a trip to Morocco'), 'Plan a trip to Morocco');
    const longTitle = deriveConversationTitle('A'.repeat(90));
    assert.equal(longTitle.length, 56);
    assert.ok(longTitle.endsWith('...'));
  });

  it('generates Firestore-safe IDs and YYYY-MM-DD date keys', () => {
    const id = generateSafeId('conv');
    assert.match(id, ID_PATTERN);
    const key = getTodayDateKey(new Date('2026-12-30T10:00:00Z'));
    assert.equal(key, '2026-12-30');
    assert.match(key, DATE_KEY_PATTERN);
  });

  it('sanitizes markdown characters in previews', () => {
    const preview = sanitizePreview('## **Hello** `world`\n\nThis is a clean preview.');
    assert.equal(preview, 'Hello world This is a clean preview.');
  });
});
