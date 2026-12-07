/** How the host shows a local file: a URL the page can load it from, or null. */
type MediaUrl = (absPath: string) => Promise<string | null>;
/** How the host copies files into a folder: each resolves to the copied files' paths. */
interface AttachPort {
    data(dir: string, name: string, base64: string): Promise<string>;
    files(dir: string, paths: string[]): Promise<string[]>;
    url(dir: string, url: string): Promise<string>;
    pick(dir: string, media: boolean): Promise<string[]>;
}

interface ScribeIssue {
    span: [number, number];
    category: string;
    message: string;
    replacements: string[];
}
type CheckText = (text: string) => Promise<ScribeIssue[]>;

interface PageViewHandle {
    readonly el: HTMLElement;
    hidden: boolean;
    editable: boolean;
    /** The text changed elsewhere (the Markdown view, a reload). */
    set(markdown: string): void;
    /** Push pending edits through onChange now. */
    flush(): void;
    focus(): void;
    destroy(): void;
    /** The text block around the caret, or the blocks a selection touches, for one-tap improve;
     *  null without focus or text. */
    paragraph(): PageParagraph | null;
    /** Put the caret on the heading `[[note#heading]]` names and scroll to it; false when none. */
    reveal(heading: string): boolean;
    /** A formatting command from outside the page (the phone's bar above the keyboard). */
    run(command: PageCommand): void;
    /** Put Markdown in at the caret as blocks (dictation's formatted text), as one undoable edit. */
    insert(markdown: string): void;
}
/** What a formatting bar can do: a mark, a block (the / menu's own), a link, list depth, history. */
type PageCommand = 'bold' | 'italic' | 'strike' | 'code' | 'link' | 'text' | 'h1' | 'h2' | 'h3' | 'ul' | 'ol' | 'todo' | 'quote' | 'codeblock' | 'hr' | 'table' | 'indent' | 'outdent' | 'undo' | 'redo';
/** What is on at the caret, for a formatting bar to show: its marks and its block. */
interface PageFormat {
    marks: ('bold' | 'italic' | 'strike' | 'code' | 'link')[];
    block: 'text' | 'h1' | 'h2' | 'h3' | 'ul' | 'ol' | 'todo' | 'quote' | 'codeblock' | 'other';
    canUndo: boolean;
    canRedo: boolean;
}
interface PageParagraph {
    text: string;
    rect: DOMRect;
    /** Replace the block's text as one undoable edit; only that block is saved changed. */
    replace(next: string): void;
    /** It is a selection: the chip shows at once. */
    selected?: boolean;
    /** The editor's box, so the selection chip sits beside the text, never over it. */
    field?: DOMRect;
}
interface NoteCompletion {
    label: string;
    /** The link's inside (`Note`, `Note#Heading`) or the whole `[[...]]`. */
    insert: string;
}
interface PageViewOptions {
    host: HTMLElement;
    text: string;
    path: string;
    /** The folder for attachments. */
    dir: () => string;
    open: (pathOrLink: string) => void;
    /** The full new text; only changed blocks differ. */
    onChange: (markdown: string) => void;
    /** The Page view can't hold this file: the tab switches to the Markdown view and shows why. */
    onCannotHold: (reason: string) => void;
    message: (text: string, bad?: boolean) => void;
    /** Notes for `[[` completion and the link box. */
    complete?: (query: string) => Promise<NoteCompletion[]>;
    /** Make a note named `name`; resolves to what a `[[link]]` to it holds, or null. */
    create?: (name: string) => Promise<string | null>;
    /** Scribe: issues in a block's plain text. Off when not given. */
    checkText?: CheckText;
    /** A Scribe fix was picked (true) or the issue ignored (false): for counts only, no text. */
    onScribeFix?: (applied: boolean) => void;
    /** Put text on the clipboard; resolves true when it did. Default: the page's own clipboard. */
    copy?: (text: string) => Promise<boolean>;
    /** A dropped or pasted file's path on disk, or '' when it has none (a desktop host has it). */
    filePath?: (file: File) => string;
    /** A URL to show a local file (an image beside the note); none means it shows as a link. */
    mediaUrl?: MediaUrl;
    /** Copying files into the note's attachments; without it, adding files says it isn't available. */
    attachments?: AttachPort;
    /** For a host whose CSP admits a <style> only with the page nonce. */
    styleNonce?: string;
    /** What is on at the caret, whenever it changes (for a formatting bar). */
    onFormat?: (format: PageFormat) => void;
    /** Which device the editor runs on, for words like "From this phone". Default: computer. */
    device?: 'computer' | 'phone';
}
declare function createPageView(options: PageViewOptions): PageViewHandle | null;

export { type AttachPort, type CheckText, type MediaUrl, type NoteCompletion, type PageCommand, type PageFormat, type PageParagraph, type PageViewHandle, type PageViewOptions, type ScribeIssue, createPageView };
