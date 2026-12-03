/**
 * Serializes asynchronous work for the same key while allowing different keys to run concurrently.
 * Rejected work never poisons the next task, and idle keys are removed after their tail settles.
 */
export class KeyedSerialQueue<TKey> {
  private readonly tails = new Map<TKey, Promise<void>>();

  run<T>(key: TKey, task: () => Promise<T>): Promise<T> {
    const previous = this.tails.get(key) ?? Promise.resolve();
    const result = previous.then(task);
    const tail = result.then(
      () => undefined,
      () => undefined
    );
    this.tails.set(key, tail);
    void tail.finally(() => {
      if (this.tails.get(key) === tail) this.tails.delete(key);
    });
    return result;
  }
}
