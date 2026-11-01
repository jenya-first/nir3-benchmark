import 'react';

// Element Timing attribute: https://wicg.github.io/element-timing/
declare module 'react' {
  interface HTMLAttributes<T> {
    elementtiming?: string | undefined;
  }
}

declare global {
  namespace astroHTML.JSX {
    interface HTMLAttributes {
      elementtiming?: string | undefined | null;
    }
  }
}
