// Size and lines of the word shown by the reading game, so every word fits its box.
// Values measured in the game: the text area of the box is 224 px wide (a little margin is kept),
// and one character of the pixel font, letter spacing included, is 0.45 em wide.
export const READING_TEXT_WIDTH = 220;
export const CHAR_WIDTH_EM = 0.46;
export const MAX_FONT_SIZE = 40;
export const MIN_FONT_SIZE = 16;
// Below this size a word on one line gets hard to read, so it is split in two lines instead.
const MIN_ONE_LINE_SIZE = 20;

const fittingSize = (charCount) =>
    Math.min(MAX_FONT_SIZE, Math.floor(READING_TEXT_WIDTH / (charCount * CHAR_WIDTH_EM)));

export const getReadingWordLayout = (word) => {
    const oneLineSize = fittingSize(word.length);
    if (oneLineSize >= MIN_ONE_LINE_SIZE) return { lines: [word], fontSize: oneLineSize };

    // Split once in the middle; the hyphen shows that the word goes on.
    const half = Math.ceil(word.length / 2);
    const lines = [`${word.slice(0, half)}-`, word.slice(half)];
    return { lines, fontSize: Math.max(MIN_FONT_SIZE, fittingSize(half + 1)) };
};
