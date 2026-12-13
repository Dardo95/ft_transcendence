/**
 * Generic object pool to reuse instances across render frames and reduce GC churn.
 */

/** Dependency-free object pool; callers supply `create` and `reset` callbacks. */
export class ObjectPool<T> {
  private readonly free: T[] = [];
  private readonly create: () => T;
  private readonly reset: (item: T) => void;

  constructor(create: () => T, reset: (item: T) => void) {
    this.create = create;
    this.reset = reset;
  }

  /** Returns a recycled (reset) instance from the pool, or creates a new one. */
  acquire(): T {
    const item = this.free.pop();

    if (item === undefined) {
      return this.create();
    }

    this.reset(item);
    return item;
  }

  /** Returns an instance to the pool for later reuse. */
  release(item: T): void {
    this.free.push(item);
  }

  /** Number of idle instances currently waiting in the pool. */
  get available(): number {
    return this.free.length;
  }
}
