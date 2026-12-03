import * as TS from 'typescript';

interface SourceFile {
    path: string;
    text: string;
}
interface CollectResult {
    /** Every key, sorted. */
    keys: string[];
    /** t() calls whose first argument is not a plain string: the key cannot be known, so they are errors. */
    problems: string[];
}
/** JSX text as React receives it: entities decoded, lines joined the way Babel joins them. */
declare function jsxTextValue(raw: string): string;
declare function collectStrings(ts: typeof TS, files: readonly SourceFile[]): CollectResult;

export { type CollectResult, type SourceFile, collectStrings, jsxTextValue };
