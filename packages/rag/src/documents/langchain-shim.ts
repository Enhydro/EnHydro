// The two pieces of @langchain/core that @langchain/textsplitters imports, as plain classes. The
// splitter is bundled into this package's build (tsup.config.ts) with @langchain/core/* resolved
// here, so desktop and React Native load one file and never pull LangChain's runnable, tracing
// and network stack. Only what the recursive and markdown splitters touch is provided.

export class Document<Metadata extends Record<string, unknown> = Record<string, unknown>> {
  pageContent: string;
  metadata: Metadata;
  id?: string;

  constructor(fields: { pageContent: string; metadata?: Metadata; id?: string }) {
    this.pageContent = fields.pageContent;
    this.metadata = fields.metadata ?? ({} as Metadata);
    if (fields.id !== undefined) this.id = fields.id;
  }
}

export abstract class BaseDocumentTransformer {
  // The splitter passes its constructor fields up; nothing here needs them.
  constructor(_fields?: unknown) {}
}

/** Used only by TokenTextSplitter, which this package never constructs. */
export async function getEncoding(): Promise<never> {
  throw new Error('Token-based splitting is not bundled.');
}
