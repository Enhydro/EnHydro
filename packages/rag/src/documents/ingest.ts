// Ingest: read → clean → split → keyword-searchable at once → embed in the background → OCR pages
// with no text → document map. Resumable (vectors are written per batch; a restart continues where
// it stopped), deduplicated by content hash, and it yields to the foreground between batches so a
// chat reply is never slowed by indexing (GPT4All users' top complaint was slow, stalling indexing).

import { cleanPages, normalizeText } from './clean';
import { documentMap } from './map';
import { pageNeedsOcr } from './page-quality';
import { indexedText, splitPages } from './split';
import type {
  DocumentChunk,
  DocumentIndexStore,
  DocumentPage,
  DocumentProgress,
  DocumentSource,
  EmbedPort,
  ExtractPort,
  PageOcrPort,
  Scheduler,
  StoredDocument,
} from './ports';

/** Bump when splitting or cleaning changes: stored documents re-index lazily. */
export const DOCUMENT_SCHEMA_VERSION = 1;
/** Texts per embedding call. Embedding itself runs one by one; this only saves round trips. */
const EMBED_BATCH = 16;
const OCR_BATCH = 4;
const NO_EMBEDDER = 'none';

export interface DocumentIngestDeps {
  extract: ExtractPort;
  store: DocumentIndexStore;
  scheduler: Scheduler;
  embed?: EmbedPort | null;
  ocr?: PageOcrPort | null;
  onProgress?: (progress: DocumentProgress) => void;
  now?: () => number;
  /** Background failures that do not fail the document (e.g. the embedding model is missing). */
  onWarning?: (message: string, error: unknown) => void;
}

export interface IndexSnapshot {
  document: StoredDocument;
  chunks: DocumentChunk[];
  vectors: Map<number, Float32Array>;
  map: number[];
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export class DocumentIngestService {
  private readonly running = new Map<string, Promise<void>>();
  private readonly progress = new Map<string, DocumentProgress>();
  private readonly cache = new Map<string, { key: string; chunks: DocumentChunk[]; vectors: Map<number, Float32Array> }>();
  private controller = new AbortController();

  constructor(private readonly deps: DocumentIngestDeps) {}

  private now(): number {
    return this.deps.now?.() ?? Date.now();
  }

  private report(progress: DocumentProgress): void {
    this.progress.set(progress.id, progress);
    this.deps.onProgress?.(progress);
  }

  /** The last progress reported for a document in this session. */
  progressOf(id: string): DocumentProgress | undefined {
    return this.progress.get(id);
  }

  /** Start (or join) ingesting a document. Never rejects; failures are recorded on the document. */
  ingest(source: DocumentSource): Promise<void> {
    const existing = this.running.get(source.id);
    if (existing) return existing;
    const job = this.run(source)
      .catch(async (error: unknown) => {
        const message = error instanceof Error ? error.message : String(error);
        await this.deps.store.updateDocument(source.id, { state: 'failed', error: message }).catch(() => {});
        this.report({ id: source.id, name: source.name, phase: 'failed', done: 0, total: 0, pageCount: 0, error: message });
      })
      .finally(() => this.running.delete(source.id));
    this.running.set(source.id, job);
    return job;
  }

  isRunning(id: string): boolean {
    return this.running.has(id);
  }

  /** Stop background work (app quit). Stored progress lets the next run resume. */
  shutdown(): void {
    this.controller.abort();
    this.controller = new AbortController();
  }

  private async run(source: DocumentSource): Promise<void> {
    const { store } = this.deps;
    const signal = this.controller.signal;
    const embedder = this.deps.embed?.embedder ?? NO_EMBEDDER;
    const existing = await store.getDocument(source.id);
    const fresh = existing?.schemaVersion === DOCUMENT_SCHEMA_VERSION && existing.state !== 'failed';
    const needsOcrWork = (existing?.unreadablePages ?? 0) > 0 && !!this.deps.ocr;
    if (fresh && existing.state === 'ready' && existing.embedder === embedder && !needsOcrWork) {
      await store.updateDocument(source.id, { lastUsedAt: this.now() });
      this.report({ id: source.id, name: source.name, phase: 'ready', done: existing.chunkCount, total: existing.chunkCount, pageCount: existing.pageCount });
      return;
    }

    // 1. Pages.
    let pages: DocumentPage[];
    let document: StoredDocument;
    if (fresh && existing.state !== 'reading' && existing.pageCount > 0) {
      pages = await store.readPages(source.id);
      document = existing;
    } else {
      document = {
        id: source.id,
        name: source.name,
        kind: source.kind,
        state: 'reading',
        pageCount: 0,
        chunkCount: 0,
        embeddedCount: 0,
        unreadablePages: 0,
        embedder,
        schemaVersion: DOCUMENT_SCHEMA_VERSION,
        createdAt: existing?.createdAt ?? this.now(),
        lastUsedAt: this.now(),
      };
      await store.putDocument(document);
      pages = [];
      // Each batch is stored as it is read, so the first pages are readable (a preview, a turn
      // that cannot wait) long before a big document finishes.
      let stored: Promise<void> = Promise.resolve();
      const { pageCount } = await this.deps.extract.extract(source, {
        signal,
        onPages: (batch) => {
          const marked = batch.map((page) => ({ ...page, needsOcr: page.needsOcr ?? pageNeedsOcr(page.text) }));
          pages.push(...marked);
          stored = stored.then(() => store.putPages(source.id, marked));
          this.report({ id: source.id, name: source.name, phase: 'reading', done: pages.length, total: 0, pageCount: pages.length });
        },
      });
      await stored;
      await store.clearChunks(source.id);
      document = { ...document, pageCount: Math.max(pageCount, pages.length), chunkCount: 0, embeddedCount: 0 };
      await store.updateDocument(source.id, { pageCount: document.pageCount, chunkCount: 0, embeddedCount: 0 });
    }
    if (signal.aborted) return;

    // 2. Passages: keyword search works as soon as they are stored.
    let chunks = document.chunkCount > 0 ? await store.readChunks(source.id) : [];
    if (!chunks.length) {
      const readable = cleanPages(pages.filter((page) => !page.needsOcr));
      chunks = (await splitPages(source.id, source.kind, readable)).chunks;
      await store.appendChunks(source.id, chunks);
    }
    const unreadable = pages.filter((page) => page.needsOcr).length;
    document = { ...document, state: 'indexing', chunkCount: chunks.length, unreadablePages: unreadable };
    await store.updateDocument(source.id, { state: 'indexing', chunkCount: chunks.length, unreadablePages: unreadable });

    // 3. Vectors, from where they stopped.
    let embeddedCount = document.embedder === embedder ? Math.min(document.embeddedCount, chunks.length) : 0;
    embeddedCount = await this.embed(source, chunks, embeddedCount, document.pageCount);
    if (signal.aborted) return;

    // 4. OCR for pages without text, appended as they are read.
    if (unreadable && this.deps.ocr) {
      const result = await this.ocr(source, pages, chunks, embeddedCount, document.pageCount);
      chunks = result.chunks;
      embeddedCount = result.embeddedCount;
      if (signal.aborted) return;
    }

    // 5. The document map.
    const vectors = await store.readVectors(source.id);
    await store.putMap(source.id, documentMap(chunks.map((chunk) => chunk.position), vectors));
    const finalUnreadable = (await store.readPages(source.id)).filter((page) => page.needsOcr).length;
    await store.updateDocument(source.id, {
      state: 'ready',
      chunkCount: chunks.length,
      embeddedCount,
      embedder: embeddedCount === chunks.length ? embedder : NO_EMBEDDER,
      unreadablePages: finalUnreadable,
      lastUsedAt: this.now(),
    });
    this.report({ id: source.id, name: source.name, phase: 'ready', done: chunks.length, total: chunks.length, pageCount: document.pageCount });
  }

  private async embed(source: DocumentSource, chunks: DocumentChunk[], from: number, pageCount: number): Promise<number> {
    const embedPort = this.deps.embed;
    if (!embedPort) return from;
    const signal = this.controller.signal;
    let done = from;
    try {
      while (done < chunks.length) {
        await this.deps.scheduler.yieldToForeground();
        if (signal.aborted) return done;
        const batch = chunks.slice(done, done + EMBED_BATCH);
        const vectors = await embedPort.embedPassages(batch.map((chunk) => indexedText(source.name, chunk)));
        await this.deps.store.putVectors(source.id, batch[0]!.position, vectors);
        done += batch.length;
        await this.deps.store.updateDocument(source.id, { embeddedCount: done, embedder: embedPort.embedder });
        this.report({ id: source.id, name: source.name, phase: 'indexing', done, total: chunks.length, pageCount });
      }
    } catch (error) {
      // Without vectors, keyword search and reranking still answer. A later ingest re-embeds.
      this.deps.onWarning?.(`Embedding ${source.name} stopped at ${done}/${chunks.length}`, error);
    }
    return done;
  }

  private async ocr(
    source: DocumentSource,
    pages: DocumentPage[],
    chunks: DocumentChunk[],
    embeddedCount: number,
    pageCount: number
  ): Promise<{ chunks: DocumentChunk[]; embeddedCount: number }> {
    const ocrPort = this.deps.ocr!;
    const signal = this.controller.signal;
    const pending = pages.filter((page) => page.needsOcr).map((page) => page.page);
    const byPage = new Map(pages.map((page) => [page.page, page]));
    let all = chunks;
    let embedded = embeddedCount;
    let read = 0;
    for (let i = 0; i < pending.length; i += OCR_BATCH) {
      await this.deps.scheduler.yieldToForeground();
      if (signal.aborted) break;
      const batch = pending.slice(i, i + OCR_BATCH);
      let recognized: DocumentPage[] = [];
      try {
        recognized = await ocrPort.recognize(source, batch, { signal });
      } catch (error) {
        this.deps.onWarning?.(`OCR of ${source.name} pages ${batch.join(', ')} failed`, error);
      }
      const added: DocumentPage[] = [];
      for (const page of recognized) {
        const text = normalizeText(page.text).trim();
        if (!text) continue;
        const updated = { ...byPage.get(page.page)!, text, needsOcr: false };
        byPage.set(page.page, updated);
        added.push(updated);
      }
      read += batch.length;
      if (added.length) {
        await this.deps.store.putPages(source.id, [...byPage.values()]);
        const next = all.length ? Math.max(...all.map((chunk) => chunk.position)) + 1 : 0;
        const split = await splitPages(source.id, source.kind, added, next);
        await this.deps.store.appendChunks(source.id, split.chunks);
        all = [...all, ...split.chunks];
        await this.deps.store.updateDocument(source.id, {
          chunkCount: all.length,
          unreadablePages: [...byPage.values()].filter((page) => page.needsOcr).length,
        });
        embedded = await this.embed(source, all, embedded, pageCount);
      }
      this.report({ id: source.id, name: source.name, phase: 'ocr', done: read, total: pending.length, pageCount });
    }
    return { chunks: all, embeddedCount: embedded };
  }

  /** What is ready for a turn, waiting up to `waitMs` for a running ingest. */
  async snapshot(id: string, waitMs: number): Promise<IndexSnapshot | null> {
    const pending = this.running.get(id);
    if (pending) await Promise.race([pending, sleep(waitMs)]);
    const document = await this.deps.store.getDocument(id);
    if (!document) return null;
    const key = `${document.chunkCount}:${document.embeddedCount}:${document.embedder}`;
    let cached = this.cache.get(id);
    if (!cached || cached.key !== key) {
      cached = {
        key,
        chunks: await this.deps.store.readChunks(id),
        vectors: await this.deps.store.readVectors(id),
      };
      this.cache.set(id, cached);
      // Keep the few most recent documents in memory.
      if (this.cache.size > 6) this.cache.delete(this.cache.keys().next().value!);
    }
    const map =
      (document.state === 'ready' ? await this.deps.store.readMap(id) : null) ??
      documentMap(cached.chunks.map((chunk) => chunk.position), new Map());
    await this.deps.store.updateDocument(id, { lastUsedAt: this.now() }).catch(() => {});
    return { document, chunks: cached.chunks, vectors: cached.vectors, map };
  }

  /** Delete documents that no conversation references and that have not been used for `maxAgeMs`. */
  async collectGarbage(referenced: Set<string>, maxAgeMs: number): Promise<string[]> {
    const cutoff = this.now() - maxAgeMs;
    const removed: string[] = [];
    for (const { id, lastUsedAt } of await this.deps.store.listDocuments()) {
      if (referenced.has(id) || lastUsedAt > cutoff || this.running.has(id)) continue;
      await this.deps.store.deleteDocument(id);
      this.cache.delete(id);
      removed.push(id);
    }
    return removed;
  }

  /** Delete documents right away (their last conversation was deleted). */
  async forget(ids: string[]): Promise<void> {
    for (const id of ids) {
      if (this.running.has(id)) continue;
      await this.deps.store.deleteDocument(id);
      this.cache.delete(id);
      this.progress.delete(id);
    }
  }
}
