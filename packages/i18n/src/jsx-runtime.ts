// The JSX runtime the apps compile against (Babel/esbuild `importSource: "@offgrid/i18n"`). It is React's
// own runtime with swapProps() in front, so every text child and readable prop shows in the app language.
// `react/jsx-runtime` is the app's React (a peer dependency), never a copy.
// @ts-expect-error React's types are the app's, not this package's.
import * as runtime from "react/jsx-runtime";
import { swapProps } from "./swap";

type Jsx = (type: unknown, props: unknown, key?: unknown) => unknown;
const base = runtime as { jsx: Jsx; jsxs: Jsx; Fragment: unknown };

export const Fragment = base.Fragment;
export const jsx: Jsx = (type, props, key) => base.jsx(type, swapProps(props), key);
export const jsxs: Jsx = (type, props, key) => base.jsxs(type, swapProps(props), key);
