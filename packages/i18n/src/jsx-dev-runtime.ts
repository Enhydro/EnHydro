// The development JSX runtime (Vite and Metro in dev). React's dev runtime with swapProps() in front, so dev
// keeps React's source locations and warnings.
// @ts-expect-error React's types are the app's, not this package's.
import * as runtime from "react/jsx-dev-runtime";
import { swapProps } from "./swap";

// React's jsxDEV(type, props, key, isStatic, source, self): everything after props passes through as is.
type JsxDev = (type: unknown, props: unknown, ...rest: unknown[]) => unknown;
const base = runtime as { jsxDEV: JsxDev; Fragment: unknown };

export const Fragment = base.Fragment;
export const jsxDEV: JsxDev = (type, props, ...rest) => base.jsxDEV(type, swapProps(props), ...rest);
