import 'react';

// Element Timing attribute: https://wicg.github.io/element-timing/
declare module 'react' {
  interface HTMLAttributes<T> {
    elementtiming?: string | undefined;
  }
}
