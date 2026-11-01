declare global {
  namespace App {
    interface Error {
      message: string;
      title?: string;
    }
  }
}

// Element Timing attribute: https://wicg.github.io/element-timing/
declare module 'svelte/elements' {
  interface HTMLAttributes<T> {
    elementtiming?: string | undefined | null;
  }
}

export {};
