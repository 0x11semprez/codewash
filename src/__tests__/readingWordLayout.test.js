import { describe, it, expect } from 'vitest';
import {
    READING_TEXT_WIDTH,
    CHAR_WIDTH_EM,
    MAX_FONT_SIZE,
    MIN_FONT_SIZE,
    getReadingWordLayout,
} from '../utils/readingWordLayout';
import { READING_WORDS, FUNNY_LONG_WORDS } from '../constants/gameData';

const ALL_WORDS = [...Object.values(READING_WORDS).flat(), ...FUNNY_LONG_WORDS];
const widthOf = (line, fontSize) => line.length * fontSize * CHAR_WIDTH_EM;

describe('getReadingWordLayout', () => {
    it('keeps short words on one line at the full size', () => {
        expect(getReadingWordLayout('CAT')).toEqual({ lines: ['CAT'], fontSize: MAX_FONT_SIZE });
        expect(getReadingWordLayout('CROCODILE')).toEqual({ lines: ['CROCODILE'], fontSize: MAX_FONT_SIZE });
    });

    it('keeps a sentence on one line when it fits', () => {
        expect(getReadingWordLayout('I LOVE MOM').lines).toEqual(['I LOVE MOM']);
    });

    it('makes every word of the game fit the box width', () => {
        ALL_WORDS.forEach((word) => {
            const { lines, fontSize } = getReadingWordLayout(word);
            lines.forEach((line) => expect(widthOf(line, fontSize)).toBeLessThanOrEqual(READING_TEXT_WIDTH));
        });
    });

    it('never uses more than two lines, nor a size under the minimum', () => {
        ALL_WORDS.forEach((word) => {
            const { lines, fontSize } = getReadingWordLayout(word);
            expect(lines.length).toBeLessThanOrEqual(2);
            expect(fontSize).toBeGreaterThanOrEqual(MIN_FONT_SIZE);
            expect(fontSize).toBeLessThanOrEqual(MAX_FONT_SIZE);
        });
    });

    it('splits a very long word once, in the middle, with a hyphen', () => {
        const word = 'PNEUMONOULTRAMICROSCOPICSILICOVOLCANOCONIOSIS';
        const { lines } = getReadingWordLayout(word);
        expect(lines).toHaveLength(2);
        expect(lines[0].endsWith('-')).toBe(true);
        expect(lines[0].slice(0, -1) + lines[1]).toBe(word);
        expect(Math.abs(lines[0].length - 1 - lines[1].length)).toBeLessThanOrEqual(1);
    });

    it('shrinks a long word instead of splitting it when it stays readable', () => {
        const { lines, fontSize } = getReadingWordLayout('INCOMPREHENSIBILITIES');
        expect(lines).toEqual(['INCOMPREHENSIBILITIES']);
        expect(fontSize).toBeLessThan(MAX_FONT_SIZE);
    });

    it('returns no line for an empty word', () => {
        expect(getReadingWordLayout('')).toEqual({ lines: [''], fontSize: MAX_FONT_SIZE });
    });
});
