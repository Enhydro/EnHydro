import {
  swapProps
} from "./chunk-KGUZLIUR.js";

// src/jsx-dev-runtime.ts
import * as runtime from "react/jsx-dev-runtime";
var base = runtime;
var Fragment = base.Fragment;
var jsxDEV = (type, props, ...rest) => base.jsxDEV(type, swapProps(props), ...rest);
export {
  Fragment,
  jsxDEV
};
