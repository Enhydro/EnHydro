import {
  swapProps
} from "./chunk-SSIEDTDT.js";

// src/jsx-runtime.ts
import * as runtime from "react/jsx-runtime";
var base = runtime;
var Fragment = base.Fragment;
var jsx = (type, props, key) => base.jsx(type, swapProps(props), key);
var jsxs = (type, props, key) => base.jsxs(type, swapProps(props), key);
export {
  Fragment,
  jsx,
  jsxs
};
