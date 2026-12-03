// src/index.ts
import { Editor } from "@tiptap/core";
import StarterKit from "@tiptap/starter-kit";
import { Markdown } from "@tiptap/markdown";
import { Marked } from "marked";
import { Table, TableRow, TableHeader, TableCell } from "@tiptap/extension-table";
import { TaskList, TaskItem } from "@tiptap/extension-list";
import { Placeholder } from "@tiptap/extensions";
import { NodeSelection, TextSelection } from "@tiptap/pm/state";
import { Fragment } from "@tiptap/pm/model";
import { headingKey, tableOfContents, TOC_MARKER } from "@offgrid/notes";

// src/doc.ts
import {
  blockText,
  pageViewBlockers,
  saveChangedBlocks,
  splitBlocks,
  splitFrontmatter
} from "@offgrid/notes";
var SUPPORTED = /* @__PURE__ */ new Set([
  "html",
  "footnotes",
  "math",
  "comments",
  "dataview"
]);
var NAMES = {
  "setext-headings": "underlined headings",
  "reference-links": "reference links",
  "indented-code": "indented code",
  html: "HTML",
  math: "math",
  footnotes: "footnotes",
  comments: "comments",
  dataview: "Dataview queries"
};
function cannotHold(text) {
  const body = splitFrontmatter(text).body.replace(/^ {0,3}\[\^[^\]\n]+\]:.*$/gm, "");
  const found = pageViewBlockers(body, SUPPORTED);
  if (!found.length) return null;
  return `Opened as Markdown to keep it intact (it has ${found.map((k) => NAMES[k] ?? k).join(", ")})`;
}
function keepRaw(b, text) {
  if (b.kind === "math" || b.kind === "html") return true;
  if (b.kind === "code") return false;
  if (text.includes("%%") || text.includes("$$")) return true;
  if (/<!--|<\/?[a-zA-Z][\w-]*(?:\s[^<>]*)?\/?>/.test(text)) return true;
  if (/^ {0,3}\[[^\]]+\]:/m.test(text)) return true;
  if (b.kind === "table" && /\[\[[^\]\n]*\\\|/.test(text)) return true;
  return false;
}
var isEmptyParagraph = (n) => n.type === "paragraph" && !(n.content ?? []).length;
var rawNode = (text) => ({ type: "rawBlock", attrs: { raw: text } });
function blockNode(codec, schema, map, b) {
  const text = blockText(map, b);
  if (b.kind === "frontmatter") return { type: "frontmatter", attrs: { raw: text } };
  if (keepRaw(b, text)) return rawNode(text);
  try {
    const nodes = (codec.parse(text).content ?? []).filter((n) => !isEmptyParagraph(n));
    const only = nodes[0];
    if (nodes.length !== 1 || !only) return rawNode(text);
    schema.nodeFromJSON(only).check();
    if (!codec.serialize({ type: "doc", content: [only] }).trim()) return rawNode(text);
    return only;
  } catch {
    return rawNode(text);
  }
}
function buildNodes(codec, schema, text) {
  const map = splitBlocks(text);
  const nodes = map.blocks.map((b) => {
    const json = blockNode(codec, schema, map, b);
    try {
      return schema.nodeFromJSON(json);
    } catch {
      return schema.nodeFromJSON(rawNode(blockText(map, b)));
    }
  });
  return { map, nodes };
}
function bareAmpersands(md) {
  return md.replace(
    /(`+)[\s\S]*?\1|&amp;(?![a-zA-Z][a-zA-Z0-9]*;|#[0-9]+;|#[xX][0-9a-fA-F]+;)/g,
    (match, ticks) => ticks ? match : "&"
  );
}
function bareBrackets(md) {
  return md.replace(
    /(`+)[\s\S]*?\1|(?<![!\\[\]])\\\[([^[\]\\\n]*)\\\](?!\\?[([:])/g,
    (match, ticks, words) => ticks || words === void 0 || /^(?:\s*|[xX]|\^.*)$/.test(words) ? match : `[${words}]`
  );
}
function holdsVerbatim(node) {
  let verbatim = !!node.type.spec.code || node.attrs.raw !== void 0;
  node.descendants((child) => {
    if (child.type.spec.code || child.attrs.raw !== void 0) verbatim = true;
    return !verbatim;
  });
  return verbatim;
}
var BLOCK_START = /^( {0,3})(#{1,6}(?=[ \t]|$)|>|[-+*](?=[ \t])|\d{1,9}[.)](?=[ \t]|$)|(?:-[ \t]*){3,}$|(?:\*[ \t]*){3,}$|(?:_[ \t]*){3,}$|`{3,}|~{3,})/;
function literalLineStarts(md) {
  return md.split("\n").map(
    (line) => line.replace(BLOCK_START, (_m, indent, mark) => {
      const d = /^\d+/.exec(mark);
      return d ? `${indent}${d[0]}\\${mark.slice(d[0].length)}` : `${indent}\\${mark}`;
    })
  ).join("\n");
}
function nodeSerializer(codec) {
  const cache = /* @__PURE__ */ new WeakMap();
  return (node) => {
    const hit = cache.get(node);
    if (hit !== void 0) return hit;
    let md;
    try {
      md = codec.serialize({ type: "doc", content: [node.toJSON()] });
      if (!holdsVerbatim(node)) md = bareBrackets(bareAmpersands(md));
      if (node.type.name === "paragraph") md = literalLineStarts(md);
    } catch {
      md = node.textContent;
    }
    cache.set(node, md);
    return md;
  };
}
function blockNodes(doc) {
  const out = [];
  doc.forEach((n) => {
    if (n.type.name === "paragraph" && n.childCount === 0) return;
    out.push(n);
  });
  return out;
}
function loadedFrom(doc, map, text, serialize) {
  const nodes = blockNodes(doc);
  if (nodes.length !== map.blocks.length) return null;
  const loaded = nodes.map(serialize);
  if (saveChangedBlocks(map, loaded, loaded) !== text) return null;
  return { map, loaded, text };
}
function compose(state, doc, serialize) {
  return saveChangedBlocks(state.map, state.loaded, blockNodes(doc).map(serialize));
}

// src/nodes.ts
import { InputRule, Node, mergeAttributes } from "@tiptap/core";
import { parseFrontmatter, WIKI_INNER } from "@offgrid/notes";

// src/media.ts
var sepOf = (dir) => dir.includes("\\") && !dir.includes("/") ? "\\" : "/";
function join(dir, rel) {
  const sep = sepOf(dir);
  const tail = sep === "/" ? rel : rel.replace(/\//g, "\\");
  return dir.endsWith(sep) ? dir + tail : dir + sep + tail;
}
var failure = (error) => error instanceof Error && error.message ? error.message : "That didn\u2019t work. Try again.";
var VIDEO = /\.(mp4|mov|m4v|webm)$/i;
var IMAGE = /\.(png|jpe?g|gif|webp|heic|heif|tiff?|bmp|ico|svg|avif)$/i;
function resolveSrc(dir, src) {
  if (!src || /^[a-z][a-z0-9+.-]+:/i.test(src) && !/^file:/i.test(src)) return { web: src };
  let p = src;
  try {
    p = decodeURIComponent(src);
  } catch {
  }
  if (p.startsWith("file://")) p = p.slice(7);
  if (p.startsWith("/") || /^[a-zA-Z]:[\\/]/.test(p)) return { file: p };
  const sep = dir.includes("\\") && !dir.includes("/") ? "\\" : "/";
  const out = dir.split(/[\\/]/);
  for (const s of p.split(/[\\/]/)) {
    if (s === "..") out.pop();
    else if (s && s !== ".") out.push(s);
  }
  return { file: out.join(sep) };
}
function relPath(dir, p) {
  const inside = dir && (p.startsWith(dir + "/") || p.startsWith(dir + "\\"));
  return (inside ? p.slice(dir.length + 1) : p).split(/[\\/]/).map((s) => /^[a-zA-Z]:$/.test(s) ? s : encodeURIComponent(s)).join("/");
}
function embedCandidates(dir, target) {
  if (!dir) return [];
  const t = target.replace(/\\/g, "/");
  return [join(dir, t), join(dir, `attachments/${t}`)];
}
var hostMediaUrl = null;
function setMediaUrl(resolve) {
  hostMediaUrl = resolve;
}
async function mediaUrl(absPath) {
  if (!hostMediaUrl) return null;
  try {
    return await hostMediaUrl(absPath);
  } catch {
    return null;
  }
}
var baseName = (p) => p.split(/[\\/]/).pop() ?? p;
function attachments(dir, message, port) {
  const run = async (f) => {
    try {
      return await f();
    } catch (error) {
      message(failure(error), true);
      return [];
    }
  };
  const host = () => {
    if (!port) throw new Error("Adding files isn\u2019t available here.");
    return port;
  };
  return {
    data: (name, base64) => run(async () => [await host().data(dir(), name, base64)]),
    files: (paths) => run(() => host().files(dir(), paths)),
    url: (url) => run(async () => [await host().url(dir(), url)]),
    pick: (media) => run(() => host().pick(dir(), media))
  };
}
function readBase64(file) {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result).split(",")[1] ?? "");
    r.onerror = () => reject(r.error ?? new Error("Couldn\u2019t read that file."));
    r.readAsDataURL(file);
  });
}
function pastedName(file) {
  if (file.name && file.name !== "image.png") return file.name;
  const stamp = (/* @__PURE__ */ new Date()).toISOString().slice(0, 19).replace(/[T:]/g, "-");
  return `pasted-${stamp}.${file.type.split("/")[1] || "png"}`;
}

// src/nodes.ts
var esc = (s) => s.replace(
  /[&<>"']/g,
  (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c] ?? c
);
var rawAttr = {
  raw: {
    default: "",
    parseHTML: (el) => el.getAttribute("data-raw") ?? "",
    renderHTML: (attrs) => ({ "data-raw": String(attrs.raw ?? "") })
  }
};
var rawOf = (node) => String(node.attrs?.raw ?? "");
function wikiParts(raw) {
  const inner = raw.replace(/^!?\[\[/, "").replace(/\]\]$/, "");
  const pipe = inner.indexOf("|");
  let left = pipe >= 0 ? inner.slice(0, pipe) : inner;
  if (left.endsWith("\\")) left = left.slice(0, -1);
  const alias = pipe >= 0 ? inner.slice(pipe + 1) : "";
  const hash = left.indexOf("#");
  return {
    target: (hash >= 0 ? left.slice(0, hash) : left).trim(),
    sub: hash >= 0 ? left.slice(hash + 1).trim() : "",
    alias
  };
}
function wikiLabel(raw) {
  const { target, sub, alias } = wikiParts(raw);
  if (alias) return alias;
  const name = target.split("/").pop() ?? target;
  return sub ? name ? `${name} \u203A ${sub.replace(/^\^/, "^")}` : sub : name;
}
function rawInline(spec) {
  return Node.create({
    name: spec.name,
    group: "inline",
    inline: true,
    atom: true,
    selectable: true,
    addAttributes: () => rawAttr,
    parseHTML: () => [{ tag: `span[data-${spec.name.toLowerCase()}]` }],
    renderHTML: ({ node, HTMLAttributes }) => [
      "span",
      mergeAttributes(HTMLAttributes, {
        [`data-${spec.name.toLowerCase()}`]: "",
        class: spec.cls,
        title: rawOf(node)
      }),
      spec.label(rawOf(node))
    ],
    renderText: ({ node }) => rawOf(node),
    markdownTokenName: spec.name,
    markdownTokenizer: {
      name: spec.name,
      level: "inline",
      start: spec.start,
      tokenize: (src) => {
        const m = spec.find.exec(src);
        return m ? { type: spec.name, raw: m[0] } : void 0;
      }
    },
    parseMarkdown: (token) => ({ type: spec.name, attrs: { raw: token.raw ?? "" } }),
    renderMarkdown: (node) => rawOf(node),
    addInputRules() {
      const input = spec.input;
      if (!input) return [];
      const type = this.type;
      return [
        new InputRule({
          find: input,
          handler: ({ state, range, match }) => {
            state.tr.replaceWith(range.from, range.to, type.create({ raw: match[0] }));
          }
        })
      ];
    }
  });
}
var indexOf = (re) => (src) => {
  const m = re.exec(src);
  return m ? m.index + (m[1]?.length ?? 0) : -1;
};
var Wikilink = rawInline({
  name: "wikilink",
  cls: "npg-wl",
  find: new RegExp(String.raw`^\[\[${WIKI_INNER}+?\]\]`),
  start: indexOf(new RegExp(String.raw`()(?<!!)\[\[${WIKI_INNER}+?\]\]`)),
  label: wikiLabel,
  input: new RegExp(String.raw`(?<!!)(\[\[${WIKI_INNER}+\]\])$`)
});
var Tag = rawInline({
  name: "tag",
  cls: "npg-tag",
  find: /^#[\p{L}\p{N}_\-/]*[\p{L}_\-/][\p{L}\p{N}_\-/]*/u,
  start: indexOf(/(^|\s)#[\p{L}\p{N}_\-/]*[\p{L}_\-/]/u),
  label: (raw) => raw
});
var BlockRef = rawInline({
  name: "blockRef",
  cls: "npg-bref",
  find: /^[ \t]*\^[A-Za-z0-9-]+[ \t]*(?=\n|$)/,
  start: indexOf(/()(?:^|[ \t])\^[A-Za-z0-9-]+[ \t]*(?=\n|$)/),
  label: (raw) => raw.trim()
});
var FootnoteRef = rawInline({
  name: "footnoteRef",
  cls: "npg-fn",
  find: /^\[\^[^\]\s]+\](?!:)/,
  start: indexOf(/()\[\^[^\]\s]+\](?!:)/),
  label: (raw) => raw.slice(2, -1)
});
var InlineMath = rawInline({
  name: "inlineMath",
  cls: "npg-math",
  find: /^\$(?:[^\s$\\]|[^\s$\\](?:[^$\n\\]|\\.)*?[^\s$\\])\$(?!\d)/,
  start: indexOf(/()(?<!\\)\$[^\s$]/),
  label: (raw) => raw
});
function Embed(ctx) {
  return Node.create({
    name: "embed",
    group: "inline",
    inline: true,
    atom: true,
    selectable: true,
    draggable: true,
    addAttributes: () => rawAttr,
    parseHTML: () => [{ tag: "span[data-embed]" }],
    renderHTML: ({ node, HTMLAttributes }) => [
      "span",
      mergeAttributes(HTMLAttributes, { "data-embed": "", class: "npg-embed" }),
      wikiLabel(rawOf(node))
    ],
    renderText: ({ node }) => rawOf(node),
    markdownTokenName: "embed",
    markdownTokenizer: {
      name: "embed",
      level: "inline",
      start: (src) => src.indexOf("![["),
      tokenize: (src) => {
        const m = new RegExp(String.raw`^!\[\[${WIKI_INNER}+?\]\]`).exec(src);
        return m ? { type: "embed", raw: m[0] } : void 0;
      }
    },
    parseMarkdown: (token) => ({ type: "embed", attrs: { raw: token.raw ?? "" } }),
    renderMarkdown: (node) => rawOf(node),
    addInputRules() {
      const type = this.type;
      return [
        new InputRule({
          find: new RegExp(String.raw`(!\[\[${WIKI_INNER}+\]\])$`),
          handler: ({ state, range, match }) => {
            state.tr.replaceWith(range.from, range.to, type.create({ raw: match[0] }));
          }
        })
      ];
    },
    addNodeView() {
      return ({ node }) => {
        const dom = document.createElement("span");
        dom.className = "npg-embed";
        dom.dataset.embed = "";
        let raw = rawOf(node);
        let generation = 0;
        const paint = () => {
          const mine = ++generation;
          const { target } = wikiParts(raw);
          const chip = () => {
            dom.className = "npg-embed";
            dom.innerHTML = `<span class="npg-chip">\u21B3 ${esc(wikiLabel(raw))}</span>`;
          };
          if (!IMAGE.test(target) && !VIDEO.test(target)) return chip();
          const tries = embedCandidates(ctx.dir(), target);
          dom.className = "npg-embed npg-embed-media";
          const next = async () => {
            const p = tries.shift();
            if (mine !== generation) return;
            if (!p) return chip();
            const url = await mediaUrl(p);
            if (mine !== generation) return;
            if (!url) return next();
            dom.innerHTML = VIDEO.test(target) ? `<video controls preload="metadata" src="${esc(url)}"></video>` : `<img src="${esc(url)}" alt="${esc(target)}" draggable="false">`;
            const media = dom.querySelector("img,video");
            if (media) media.addEventListener("error", () => void next(), { once: true });
          };
          void next();
        };
        paint();
        return {
          dom,
          update: (n) => {
            if (n.type !== node.type) return false;
            if (rawOf(n) !== raw) {
              node = n;
              raw = rawOf(n);
              paint();
            }
            return true;
          },
          ignoreMutation: () => true
        };
      };
    }
  });
}
function setRaw(view, getPos, attrs) {
  const pos = getPos();
  if (typeof pos !== "number") return;
  view.dispatch(view.state.tr.setNodeMarkup(pos, void 0, attrs));
}
var FM_PARTS = /^(---[ \t]*\r?\n)([\s\S]*?)(\r?\n)?((?:---|\.\.\.)[ \t]*)$/;
var Frontmatter = Node.create({
  name: "frontmatter",
  group: "block",
  atom: true,
  selectable: true,
  draggable: false,
  isolating: true,
  addAttributes: () => rawAttr,
  parseHTML: () => [{ tag: "div[data-frontmatter]" }],
  renderHTML: ({ HTMLAttributes }) => [
    "div",
    mergeAttributes(HTMLAttributes, { "data-frontmatter": "" })
  ],
  renderText: ({ node }) => rawOf(node),
  renderMarkdown: (node) => rawOf(node),
  addNodeView() {
    let open = true;
    return ({ node, view, getPos, editor }) => {
      const dom = document.createElement("div");
      dom.className = "npg-fm";
      dom.contentEditable = "false";
      let raw = rawOf(node);
      let editing = false;
      const paint = () => {
        const m = FM_PARTS.exec(raw);
        const yaml = m ? m[2] ?? "" : raw;
        if (editing) {
          dom.innerHTML = `<div class="npg-fm-h"><span>Properties</span><span class="npg-sp"></span><button data-fm="done">Done</button></div><textarea spellcheck="false"></textarea>`;
          const area = dom.querySelector("textarea");
          if (!area) return;
          area.value = yaml;
          area.rows = Math.min(16, Math.max(3, yaml.split("\n").length + 1));
          area.focus();
          area.addEventListener("keydown", (e) => {
            e.stopPropagation();
            if (e.key === "Escape") {
              editing = false;
              paint();
              editor.commands.focus();
            } else if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
              e.preventDefault();
              commit(area.value);
            }
          });
          area.addEventListener("blur", () => {
            if (editing) commit(area.value);
          });
          return;
        }
        const props = Object.entries(parseFrontmatter(yaml));
        const show = (v) => Array.isArray(v) ? v.map((x) => `<span class="npg-pill">${esc(String(x))}</span>`).join(" ") : esc(v == null ? "" : String(v));
        dom.innerHTML = `<div class="npg-fm-h"><button data-fm="fold" class="npg-fold${open ? " on" : ""}">\u25B8</button><span>Properties</span><em>${props.length}</em><span class="npg-sp"></span>` + (editor.isEditable ? '<button data-fm="edit">Edit</button>' : "") + "</div>" + (open ? `<dl>${props.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${show(v)}</dd>`).join("")}</dl>` + (props.length ? "" : `<pre>${esc(yaml)}</pre>`) : "");
      };
      const commit = (yaml) => {
        editing = false;
        const m = FM_PARTS.exec(raw);
        const eol = /\r\n/.test(raw) ? "\r\n" : "\n";
        const body = yaml.replace(/\r?\n/g, eol).replace(/(?:\r?\n)+$/, "");
        const next = m ? `${m[1] ?? ""}${body ? body + eol : ""}${m[4] ?? ""}` : yaml;
        if (next !== raw) setRaw(view, getPos, { raw: next });
        else paint();
      };
      dom.addEventListener("mousedown", (e) => {
        const b = e.target.closest("[data-fm]");
        if (!b) return;
        e.preventDefault();
        if (b.dataset.fm === "fold") open = !open;
        else if (b.dataset.fm === "edit") editing = true;
        else if (b.dataset.fm === "done") {
          const area = dom.querySelector("textarea");
          if (area) return commit(area.value);
        }
        paint();
      });
      paint();
      return {
        dom,
        update: (n) => {
          if (n.type !== node.type) return false;
          node = n;
          if (rawOf(n) !== raw || !editing) {
            raw = rawOf(n);
            paint();
          }
          return true;
        },
        stopEvent: (e) => dom.contains(e.target) && e.type !== "dragstart",
        ignoreMutation: () => true
      };
    };
  }
});
var CALLOUT_HEAD = /^( {0,3}>[ \t]*\[!)([\w-]+)(\][+-]?)(.*)$/;
var Callout = Node.create({
  name: "callout",
  group: "block",
  content: "block+",
  defining: true,
  addAttributes: () => ({
    head: {
      default: "> [!note]",
      parseHTML: (el) => el.getAttribute("data-head") ?? "> [!note]",
      renderHTML: (attrs) => ({ "data-head": String(attrs.head ?? "") })
    }
  }),
  parseHTML: () => [{ tag: "div[data-callout]", contentElement: ".npg-co-body" }],
  renderHTML: ({ HTMLAttributes }) => [
    "div",
    mergeAttributes(HTMLAttributes, { "data-callout": "", class: "npg-co" }),
    ["div", { class: "npg-co-body" }, 0]
  ],
  markdownTokenName: "callout",
  markdownTokenizer: {
    name: "callout",
    level: "block",
    // Required, not an optimisation: without `start`, @tiptap/markdown probes each paragraph with
    // a new marked Lexer, and every Lexer shares marked's one tokenizer, which then points at the
    // probe. The paragraph being read queues its inline text there and loses it, so every
    // paragraph after the first parsed as empty (and the Page view held it as raw Markdown).
    start: (src) => {
      const m = /^ {0,3}>[ \t]*\[![\w-]+\]/m.exec(src);
      return m ? m.index : -1;
    },
    tokenize: (src, _tokens, lexer) => {
      const m = /^ {0,3}>[ \t]*\[![\w-]+\][+-]?[^\n]*(?:\n|$)(?: {0,3}>[^\n]*(?:\n|$))*/.exec(src);
      if (!m) return void 0;
      const lines = m[0].replace(/\n$/, "").split("\n");
      const body = lines.slice(1).map((l) => l.replace(/^ {0,3}> ?/, "")).join("\n");
      return {
        type: "callout",
        raw: m[0],
        head: lines[0] ?? "",
        tokens: body.trim() ? lexer.blockTokens(body) : []
      };
    }
  },
  parseMarkdown: (token, helpers) => {
    const content = helpers.parseChildren(token.tokens ?? []);
    return {
      type: "callout",
      attrs: { head: String(token.head ?? "> [!note]") },
      content: content.length ? content : [{ type: "paragraph" }]
    };
  },
  renderMarkdown: (node, h) => {
    const head = String(node.attrs?.head ?? "> [!note]");
    const body = (node.content ?? []).map((child) => h.renderChildren([child])).filter((s) => s.trim() !== "").join("\n\n");
    if (!body) return head;
    return `${head}
${body.split("\n").map((l) => l.trim() === "" ? ">" : `> ${l}`).join("\n")}`;
  },
  addNodeView() {
    return ({ node, view, getPos, editor }) => {
      const dom = document.createElement("div");
      dom.className = "npg-co";
      dom.dataset.callout = "";
      const head = document.createElement("div");
      head.className = "npg-co-h";
      head.contentEditable = "false";
      const body = document.createElement("div");
      body.className = "npg-co-body";
      dom.append(head, body);
      let folded = false;
      const paint = (n) => {
        const raw = String(n.attrs.head ?? "");
        const m = CALLOUT_HEAD.exec(raw);
        const type = (m?.[2] ?? "note").toLowerCase();
        const fold = m?.[3]?.slice(1) ?? "";
        const title = (m?.[4] ?? "").trim();
        dom.dataset.type = type;
        if (fold === "-" && !head.childElementCount) folded = true;
        head.innerHTML = `<span class="npg-co-type">${esc(type)}</span>` + (m && editor.isEditable ? `<input class="npg-co-title" spellcheck="false" placeholder="${esc(type.charAt(0).toUpperCase() + type.slice(1))}" value="${esc(title)}">` : `<b class="npg-co-title">${esc(title || type)}</b>`) + (fold ? `<button class="npg-fold${folded ? "" : " on"}" title="Fold">\u25B8</button>` : "");
        body.hidden = folded;
        const input = head.querySelector("input");
        if (!input || !m) return;
        const commit = () => {
          const t = input.value.trim();
          if (t === title) return;
          setRaw(view, getPos, {
            head: `${m[1] ?? ""}${m[2] ?? ""}${m[3] ?? ""}${t ? ` ${t}` : ""}`
          });
        };
        input.addEventListener("keydown", (e) => {
          e.stopPropagation();
          if (e.key === "Enter") {
            e.preventDefault();
            commit();
            editor.commands.focus();
          } else if (e.key === "Escape") {
            input.value = title;
            editor.commands.focus();
          }
        });
        input.addEventListener("blur", commit);
      };
      head.addEventListener("mousedown", (e) => {
        if (e.target.closest(".npg-fold")) {
          e.preventDefault();
          folded = !folded;
          paint(node);
        }
      });
      paint(node);
      return {
        dom,
        contentDOM: body,
        update: (n) => {
          if (n.type !== node.type) return false;
          if (n.attrs.head !== node.attrs.head) paint(n);
          node = n;
          return true;
        },
        stopEvent: (e) => head.contains(e.target),
        ignoreMutation: (m) => m.type !== "selection" && head.contains(m.target)
      };
    };
  }
});
var RawBlock = Node.create({
  name: "rawBlock",
  group: "block",
  atom: true,
  selectable: true,
  draggable: true,
  addAttributes: () => rawAttr,
  parseHTML: () => [{ tag: "div[data-rawblock]" }],
  renderHTML: ({ node, HTMLAttributes }) => [
    "div",
    mergeAttributes(HTMLAttributes, { "data-rawblock": "", class: "npg-raw" }),
    ["pre", rawOf(node)]
  ],
  renderText: ({ node }) => rawOf(node),
  renderMarkdown: (node) => rawOf(node),
  addNodeView() {
    return ({ node, view, getPos, editor }) => {
      const dom = document.createElement("div");
      dom.className = "npg-raw";
      dom.contentEditable = "false";
      let raw = rawOf(node);
      let editing = false;
      const paint = () => {
        if (!editing) {
          dom.innerHTML = `<div class="npg-raw-h"><span>Markdown</span><span class="npg-sp"></span>${editor.isEditable ? '<button data-raw="edit">Edit</button>' : ""}</div><pre>${esc(raw)}</pre>`;
          return;
        }
        dom.innerHTML = '<div class="npg-raw-h"><span>Markdown</span><span class="npg-sp"></span><button data-raw="done">Done</button></div><textarea spellcheck="false"></textarea>';
        const area = dom.querySelector("textarea");
        if (!area) return;
        area.value = raw;
        area.rows = Math.min(20, Math.max(2, raw.split("\n").length + 1));
        area.focus();
        area.addEventListener("keydown", (e) => {
          e.stopPropagation();
          if (e.key === "Escape") {
            editing = false;
            paint();
            editor.commands.focus();
          } else if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
            e.preventDefault();
            commit(area.value);
          }
        });
        area.addEventListener("blur", () => {
          if (editing) commit(area.value);
        });
      };
      const commit = (text) => {
        editing = false;
        const eol = /\r\n/.test(raw) ? "\r\n" : "\n";
        const next = text.replace(/\r?\n/g, eol).replace(/(?:\r?\n)+$/, "");
        if (next !== raw) setRaw(view, getPos, { raw: next });
        else paint();
      };
      dom.addEventListener("mousedown", (e) => {
        const b = e.target.closest("[data-raw]");
        if (!b) return;
        e.preventDefault();
        if (b.dataset.raw === "edit") editing = true;
        else {
          const area = dom.querySelector("textarea");
          if (area) return commit(area.value);
        }
        paint();
      });
      dom.addEventListener("dblclick", () => {
        if (!editor.isEditable || editing) return;
        editing = true;
        paint();
      });
      paint();
      return {
        dom,
        update: (n) => {
          if (n.type !== node.type) return false;
          node = n;
          if (rawOf(n) !== raw) {
            raw = rawOf(n);
            editing = false;
            paint();
          }
          return true;
        },
        stopEvent: (e) => editing && dom.contains(e.target),
        ignoreMutation: () => true
      };
    };
  }
});
function obsidianNodes(ctx) {
  return [
    Frontmatter,
    Callout,
    RawBlock,
    Wikilink,
    Embed(ctx),
    Tag,
    BlockRef,
    FootnoteRef,
    InlineMath
  ];
}

// src/image.ts
import Image from "@tiptap/extension-image";

// src/style.ts
var CSS = `
.npage { position: relative; height: 100%; overflow: auto; color: var(--og-text); }
.npage[hidden] { display: none; }
.npg-in { max-width: 760px; margin: 0 auto; padding: var(--og-space-xxl) calc(var(--og-space-xxl) * 2) 40vh; }
.npg-doc { outline: none; font-size: 15px; line-height: 1.65; caret-color: var(--og-primary); }
.npg-doc > * + * { margin-top: 0.35em; }
.npg-doc h1, .npg-doc h2, .npg-doc h3, .npg-doc h4 { font-weight: 500; letter-spacing: -0.01em; line-height: 1.25; margin-top: 1.1em; }
.npg-doc h1 { font-size: 1.9em; } .npg-doc h2 { font-size: 1.45em; } .npg-doc h3 { font-size: 1.2em; } .npg-doc h4 { font-size: 1.05em; }
.npg-doc p.is-empty::before, .npg-doc h1.is-empty::before, .npg-doc h2.is-empty::before, .npg-doc h3.is-empty::before {
  content: attr(data-placeholder); float: left; height: 0; pointer-events: none; color: var(--og-text-muted); }
.npg-doc a { color: var(--og-primary); text-decoration: underline; text-decoration-color: color-mix(in srgb, var(--og-primary) 40%, transparent); text-underline-offset: 2px; cursor: pointer; }
.npg-doc code { font-family: var(--og-font-mono, ui-monospace, monospace); font-size: 0.88em; padding: 0 var(--og-space-xs); border-radius: 5px; background: var(--og-surface-light); }
.npg-doc pre { font-family: var(--og-font-mono, ui-monospace, monospace); font-size: 13px; line-height: 1.55; padding: var(--og-space-md) var(--og-space-md); border-radius: 9px; background: var(--og-surface); border: 1px solid var(--og-border); overflow-x: auto; white-space: pre; }
.npg-doc pre code { padding: 0; background: none; font-size: inherit; }
.npg-doc blockquote { border-left: 2px solid var(--og-border-light); padding-left: 14px; color: var(--og-text-secondary); }
.npg-doc ul, .npg-doc ol { padding-left: 1.5em; } .npg-doc ul { list-style: disc; } .npg-doc ol { list-style: decimal; }
.npg-doc li > p { margin: 0; }
.npg-doc ul[data-type="taskList"] { list-style: none; padding-left: 0.2em; }
.npg-doc ul[data-type="taskList"] li { display: flex; gap: 8px; align-items: flex-start; }
.npg-doc ul[data-type="taskList"] li > label { margin-top: 0.3em; user-select: none; }
.npg-doc ul[data-type="taskList"] li > div { flex: 1; min-width: 0; }
.npg-doc ul[data-type="taskList"] li[data-checked="true"] > div { color: var(--og-text-muted); text-decoration: line-through; }
/* Drawn from the tokens, not the OS: a native box is a white square on the dark page. */
.npg-doc input[type="checkbox"] { appearance: none; -webkit-appearance: none; margin: 0; width: 15px; height: 15px; border: 1.5px solid var(--og-text-muted); border-radius: 4px; background: transparent; cursor: pointer; display: inline-grid; place-content: center; transition: background-color 120ms ease-out, border-color 120ms ease-out; }
.npg-doc input[type="checkbox"]::after { content: ""; width: 8px; height: 4px; margin-top: -2px; border-left: 2px solid var(--og-background, #fff); border-bottom: 2px solid var(--og-background, #fff); transform: rotate(-45deg) scale(0); transition: transform 120ms ease-out; }
.npg-doc input[type="checkbox"]:checked { background: var(--og-primary); border-color: var(--og-primary); }
.npg-doc input[type="checkbox"]:checked::after { transform: rotate(-45deg) scale(1); }
/* The one accent: selected text shows emerald, not the OS blue. */
.npg-doc ::selection { background: color-mix(in srgb, var(--og-primary) 28%, transparent); }
.npg-doc hr { border: none; border-top: 1px solid var(--og-border); margin: var(--og-space-lg) 0; }
.npg-doc table { border-collapse: collapse; width: 100%; margin: var(--og-space-sm) 0; font-size: 14px; }
.npg-doc th, .npg-doc td { border: 1px solid var(--og-border); padding: calc(var(--og-space-xs) * 1.5) calc(var(--og-space-sm) * 1.25); vertical-align: top; min-width: 60px; }
.npg-doc th { font-weight: 500; background: var(--og-surface); text-align: left; }
.npg-doc .selectedCell { background: color-mix(in srgb, var(--og-primary) 12%, transparent); }
.npg-doc .ProseMirror-selectednode { outline: 2px solid color-mix(in srgb, var(--og-primary) 55%, transparent); outline-offset: 2px; border-radius: 6px; }
.npg-doc .ProseMirror-gapcursor:after { border-top-color: var(--og-text); }
/* ProseMirror's caret helper after an inline atom (a [[link]] ending a line) stays inline; the base CSS makes every img a block, which added an empty line. */
.npg-doc img.ProseMirror-separator { display: inline !important; border: none !important; margin: 0 !important; }
.npg-wl { color: var(--og-primary); cursor: pointer; border-radius: 4px; }
.npg-wl:hover { background: color-mix(in srgb, var(--og-primary) 12%, transparent); }
.npg-tag { color: var(--og-primary); background: color-mix(in srgb, var(--og-primary) 10%, transparent); padding: 0 6px; border-radius: 999px; font-size: 0.9em; }
.npg-bref { color: var(--og-text-muted); font-family: var(--og-font-mono, ui-monospace, monospace); font-size: 0.78em; margin-left: 4px; }
.npg-fn { color: var(--og-primary); font-size: 0.75em; vertical-align: super; }
.npg-fn::before { content: '['; } .npg-fn::after { content: ']'; }
.npg-math { font-family: var(--og-font-mono, ui-monospace, monospace); font-size: 0.9em; color: var(--og-text-secondary); }
.npg-embed { display: inline-block; max-width: 100%; vertical-align: top; }
.npg-embed-media { display: block; }
.npg-embed img, .npg-embed video, .npg-media img, .npg-media video { display: block; max-width: 100%; max-height: 70vh; border-radius: 9px; }
.npg-chip { display: inline-flex; gap: 6px; align-items: center; padding: calc(var(--og-space-xs) / 2) calc(var(--og-space-sm) * 1.25); border-radius: 999px; border: 1px solid var(--og-border); background: var(--og-surface); color: var(--og-text-secondary); cursor: pointer; font-size: 0.92em; }
.npg-chip:hover { border-color: var(--og-border-light); color: var(--og-text); }
.npg-media { display: inline-block; max-width: 100%; margin: var(--og-space-xs) 0; }
.npg-card { display: inline-flex; gap: 10px; align-items: center; padding: calc(var(--og-space-sm) * 1.25) var(--og-space-md); border-radius: 9px; border: 1px solid var(--og-border); background: var(--og-surface); color: var(--og-text-secondary); font-size: 13px; }
.npg-card b { font-weight: 500; color: var(--og-text); }
.npg-card span { color: var(--og-text-muted); }
.npg-card.bad { border-color: color-mix(in srgb, var(--og-error) 50%, transparent); }
.npg-card button, .npg-fm button, .npg-raw button { font: inherit; font-size: 12px; padding: calc(var(--og-space-xs) / 2) calc(var(--og-space-sm) * 1.25); height: 24px; border-radius: 999px; border: 1px solid var(--og-border-light); color: var(--og-text-secondary); background: transparent; cursor: pointer; }
.npg-card button:hover, .npg-fm button:hover, .npg-raw button:hover { border-color: var(--og-primary); color: var(--og-primary); }
.npg-fm, .npg-raw { border: 1px solid var(--og-border); border-radius: 8px; background: color-mix(in srgb, var(--og-surface) 60%, transparent); padding: var(--og-space-sm) var(--og-space-md); margin: var(--og-space-xs) 0 var(--og-space-md); }
.npg-fm-h, .npg-raw-h { display: flex; align-items: center; gap: 8px; font-family: var(--og-font-mono, ui-monospace, monospace); font-size: 11px; text-transform: uppercase; letter-spacing: 0.06em; color: var(--og-text-muted); }
.npg-fm-h em { font-style: normal; } .npg-sp { flex: 1; }
.npg-fm button.npg-fold, .npg-co-h .npg-fold { border: none; padding: 0 4px; height: 20px; transition: transform 160ms var(--og-ease-out, ease-out); }
.npg-fold.on { transform: rotate(90deg); }
.npg-fm dl { display: grid; grid-template-columns: minmax(90px, max-content) 1fr; gap: 4px 16px; margin: var(--og-space-sm) 0 calc(var(--og-space-xs) / 2); font-size: 13px; }
.npg-fm dt { color: var(--og-text-muted); } .npg-fm dd { margin: 0; color: var(--og-text); overflow-wrap: anywhere; }
.npg-pill { display: inline-block; padding: 0 8px; border-radius: 999px; background: var(--og-surface-light); font-size: 12px; }
.npg-fm pre, .npg-raw pre { margin: calc(var(--og-space-xs) * 1.5) 0 0; padding: 0; border: none; background: none; font-size: 12.5px; white-space: pre-wrap; color: var(--og-text-secondary); }
.npg-fm textarea, .npg-raw textarea { display: block; width: 100%; margin-top: 8px; resize: vertical; font-family: var(--og-font-mono, ui-monospace, monospace); font-size: 12.5px; line-height: 1.5; color: var(--og-text); background: var(--og-background); border: 1px solid var(--og-border); border-radius: 9px; padding: var(--og-space-sm) calc(var(--og-space-sm) * 1.25); outline: none; }
.npg-fm textarea:focus, .npg-raw textarea:focus { border-color: var(--og-primary); }
.npg-co { border: 1px solid var(--og-border); border-left: 2px solid var(--og-primary); border-radius: 9px; padding: var(--og-space-sm) var(--og-space-md); background: color-mix(in srgb, var(--og-surface) 60%, transparent); }
.npg-co-h { display: flex; align-items: center; gap: 8px; }
.npg-co-type { font-family: var(--og-font-mono, ui-monospace, monospace); font-size: 10.5px; text-transform: uppercase; letter-spacing: 0.06em; color: var(--og-primary); }
.npg-co-title { flex: 1; font: inherit; font-weight: 500; background: none; border: none; outline: none; color: var(--og-text); padding: 0; }
.npg-co-body > :first-child { margin-top: 2px; }
.npg-issue { text-decoration: underline dotted var(--ogs-underline, 1.5px) var(--og-text-muted); text-underline-offset: var(--ogs-underline-offset, 3px); cursor: pointer; }
.npg-issue[data-cat="spelling"], .npg-issue[data-cat="grammar"], .npg-issue[data-cat="punctuation"] { text-decoration-style: solid; }
.npg-issue:hover { text-decoration-color: var(--og-text-secondary); }
/* Drawn as a background so it reaches 2px past each side without moving the text. */
.npg-issue[data-short] { text-decoration: none; padding: 0 2px; margin: 0 -2px; background: linear-gradient(var(--og-text-secondary), var(--og-text-secondary)) 0 calc(100% - 2px) / 100% var(--ogs-underline, 1.5px) no-repeat; }
.npg-h { position: absolute; display: flex; gap: 2px; z-index: 5; transition: top 120ms var(--og-ease-out, ease-out); }
.npg-h[hidden] { display: none; }
.npg-h button { width: 24px; height: 24px; display: grid; place-items: center; border: none; border-radius: 6px; background: transparent; color: var(--og-text-muted); cursor: pointer; }
.npg-h button:hover { background: var(--og-surface-light); color: var(--og-text); }
.npg-grip { cursor: grab; } .npg-grip:active { cursor: grabbing; }
.npg-pop { position: absolute; z-index: 20; border: 1px solid var(--og-border); border-radius: 8px; background: var(--og-background); padding: var(--og-space-xs); font-size: 13px; animation: npg-in 160ms var(--og-ease-out, ease-out); }
.npg-pop[hidden] { display: none; }
@keyframes npg-in { from { opacity: 0; transform: scale(0.96); } }
@media (prefers-reduced-motion: reduce) { .npg-pop, .npg-h, .npg-fold { animation: none; transition: none; } }
.npg-bub, .npg-tbl, .npg-lnk { display: flex; align-items: center; gap: 2px; }
.npg-pop button { font: inherit; height: 28px; min-width: 28px; padding: 0 8px; border: none; border-radius: 7px; background: transparent; color: var(--og-text-secondary); cursor: pointer; white-space: nowrap; }
.npg-pop button:hover, .npg-pop button.on { background: var(--og-surface-light); color: var(--og-text); }
.npg-pop button.bad { color: var(--og-error); }
.npg-bub i { width: 1px; height: 18px; background: var(--og-border); margin: 0 3px; }
.npg-menu, .npg-cmp, .npg-fix { flex-direction: column; width: 280px; max-height: 340px; overflow-y: auto; }
.npg-menu button, .npg-cmp button { display: flex; width: 100%; height: auto; padding: calc(var(--og-space-xs) * 1.5) var(--og-space-sm); gap: 10px; align-items: center; text-align: left; }
.npg-menu .ic { width: 30px; height: 30px; flex: none; display: grid; place-items: center; border: 1px solid var(--og-border); border-radius: 8px; font-size: 12px; color: var(--og-text-secondary); background: var(--og-surface); }
.npg-menu b { display: block; font-weight: 400; color: var(--og-text); }
.npg-menu em { display: block; font-style: normal; font-size: 11.5px; color: var(--og-text-muted); }
.npg-mh { padding: calc(var(--og-space-xs) * 1.5) var(--og-space-sm) var(--og-space-xs); font-family: var(--og-font-mono, ui-monospace, monospace); font-size: 10.5px; text-transform: uppercase; letter-spacing: 0.06em; color: var(--og-text-muted); }
.npg-lnk input { width: 300px; height: 28px; font: inherit; color: var(--og-text); background: var(--og-surface); border: 1px solid var(--og-border); border-radius: 7px; padding: 0 8px; outline: none; }
.npg-lnk input:focus { border-color: var(--og-primary); }
.npg-lnk.npg-pick { flex-direction: column; align-items: stretch; width: 320px; gap: 0; }
.npg-pick input { width: 100%; }
.npg-pick [role="listbox"] { display: flex; flex-direction: column; max-height: 280px; overflow-y: auto; margin-top: var(--og-space-xs); }
.npg-pick [role="listbox"]:empty { display: none; }
.npg-pick [role="option"], .npg-cmp [role="option"] { display: flex; width: 100%; height: auto; padding: calc(var(--og-space-xs) * 1.5) var(--og-space-sm); gap: var(--og-space-sm); align-items: center; text-align: left; }
.npg-oi { flex: none; display: grid; place-items: center; color: var(--og-text-muted); }
.npg-oi svg { width: 16px; height: 16px; }
.npg-ot { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.npg-pick .npg-rm { align-self: flex-start; margin-top: var(--og-space-xs); color: var(--og-text-muted); }
.npg-toc { margin: var(--og-space-sm) 0 var(--og-space-md); padding: var(--og-space-xs) 0 var(--og-space-xs) var(--og-space-sm); border-left: 1px solid var(--og-border); }
.npg-toc-h { padding: 0 var(--og-space-sm) var(--og-space-xs); font-family: var(--og-font-mono, ui-monospace, monospace); font-size: var(--og-type-label-size); text-transform: uppercase; letter-spacing: 0.06em; color: var(--og-text-muted); }
.npg-toc button { display: block; width: fit-content; max-width: 100%; font: inherit; font-size: var(--og-type-body-size); line-height: 1.5; text-align: left; color: var(--og-text-secondary); background: transparent; border: none; border-radius: var(--og-space-xs); padding-top: calc(var(--og-space-xs) / 2); padding-bottom: calc(var(--og-space-xs) / 2); padding-right: var(--og-space-sm); cursor: pointer; transition: color var(--og-dur, 160ms) var(--og-ease-out, ease-out), background-color var(--og-dur, 160ms) var(--og-ease-out, ease-out); }
.npg-toc button[data-depth="0"] { padding-left: var(--og-space-sm); }
.npg-toc button[data-depth="1"] { padding-left: calc(var(--og-space-sm) + var(--og-space-md)); }
.npg-toc button[data-depth="2"] { padding-left: calc(var(--og-space-sm) + var(--og-space-md) * 2); }
.npg-toc button[data-depth="3"] { padding-left: calc(var(--og-space-sm) + var(--og-space-md) * 3); }
.npg-toc button[data-depth="4"], .npg-toc button[data-depth="5"] { padding-left: calc(var(--og-space-sm) + var(--og-space-md) * 4); }
.npg-toc button:hover { color: var(--og-text); background: var(--og-surface-light); }
.npg-toc p { margin: 0; padding: 0 var(--og-space-sm); font-size: var(--og-type-body-size); color: var(--og-text-muted); }
.npg-url { max-width: 280px; padding: 0 8px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: var(--og-text-muted); }
.npg-fix { padding: var(--og-space-sm); width: 300px; }
.npg-fix p { margin: 0 4px 6px; color: var(--og-text-secondary); line-height: 1.45; }
.npg-fix div { display: flex; flex-wrap: wrap; gap: 4px; }
.npg-fix button { border: 1px solid var(--og-border); }
.npg-fix button:hover { border-color: var(--og-primary); color: var(--og-primary); }
.npg-fix .npg-fix-more { margin-top: 6px; }
.npg-fix .npg-fix-more button { border-color: transparent; color: var(--og-text-muted); }
`;
function injectStyle(nonce) {
  if (document.getElementById("npg-style")) return;
  const style = document.createElement("style");
  style.id = "npg-style";
  if (nonce) style.nonce = nonce;
  style.textContent = CSS;
  document.head.appendChild(style);
}
var svg = (d, s = 16) => `<svg width="${s}" height="${s}" viewBox="0 0 256 256" fill="none" stroke="currentColor" stroke-width="16" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
var ICON = {
  grip: svg(
    '<circle cx="96" cy="64" r="10" fill="currentColor" stroke="none"/><circle cx="160" cy="64" r="10" fill="currentColor" stroke="none"/><circle cx="96" cy="128" r="10" fill="currentColor" stroke="none"/><circle cx="160" cy="128" r="10" fill="currentColor" stroke="none"/><circle cx="96" cy="192" r="10" fill="currentColor" stroke="none"/><circle cx="160" cy="192" r="10" fill="currentColor" stroke="none"/>'
  ),
  plus: svg('<path d="M40 128h176M128 40v176"/>'),
  image: svg(
    '<rect x="32" y="48" width="192" height="160" rx="8"/><circle cx="100" cy="100" r="14"/><path d="M32 172l50-50a8 8 0 0 1 11 0l45 45 21-21a8 8 0 0 1 11 0l54 54"/>'
  ),
  link: svg(
    '<path d="M136 72l14-14a40 40 0 0 1 56 56l-30 30a40 40 0 0 1-56 0"/><path d="M120 184l-14 14a40 40 0 0 1-56-56l30-30a40 40 0 0 1 56 0"/>'
  ),
  file: svg(
    '<path d="M200 224H56a8 8 0 0 1-8-8V40a8 8 0 0 1 8-8h96l56 56v128a8 8 0 0 1-8 8Z"/><path d="M152 32v56h56"/>',
    18
  ),
  web: svg(
    '<circle cx="128" cy="128" r="96"/><path d="M32 128h192M128 32c-24 26-36 58-36 96s12 70 36 96c24-26 36-58 36-96s-12-70-36-96Z"/>',
    18
  )
};

// src/image.ts
var esc2 = (s) => s.replace(
  /[&<>"']/g,
  (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c] ?? c
);
function MediaImage(ctx, attach) {
  return Image.extend({
    draggable: true,
    addNodeView() {
      return ({ node, getPos, editor }) => {
        const dom = document.createElement("span");
        dom.className = "npg-media";
        let current = node;
        let generation = 0;
        const card = (icon, title, sub, button, bad = false) => {
          dom.innerHTML = `<span class="npg-card${bad ? " bad" : ""}">${icon}<b>${esc2(title)}</b>${sub ? `<span>${esc2(sub)}</span>` : ""}${button}</span>`;
        };
        const paint = (n) => {
          const mine = ++generation;
          const src = String(n.attrs.src ?? "");
          const alt = String(n.attrs.alt ?? "");
          const r = resolveSrc(ctx.dir(), src);
          if ("web" in r) {
            let host = "";
            try {
              host = new URL(src).host;
            } catch {
            }
            const save = editor.isEditable && /^https?:/i.test(src) ? "<button data-get>Save a copy in this note</button>" : "";
            return card(ICON.web, alt || "Image", host, save);
          }
          const file = r.file;
          const shows = VIDEO.test(file) || IMAGE.test(file) || !/\.\w+$/.test(file);
          if (!shows)
            return card(ICON.file, alt || baseName(file), "", "<button data-open>Open</button>");
          void mediaUrl(file).then((url) => {
            if (mine !== generation) return;
            if (!url) return card(ICON.file, alt || src, `not found: ${src}`, "", true);
            dom.innerHTML = VIDEO.test(file) ? `<video controls preload="metadata" src="${esc2(url)}"></video>` : `<img src="${esc2(url)}" alt="${esc2(alt)}" draggable="false">`;
            dom.querySelector("img")?.addEventListener(
              "error",
              () => card(ICON.file, alt || src, `not found: ${src}`, "", true),
              {
                once: true
              }
            );
          });
        };
        paint(node);
        dom.addEventListener("mousedown", (e) => {
          if (e.target.closest("button,video")) e.stopPropagation();
        });
        dom.addEventListener("click", (e) => {
          const target = e.target;
          const r = resolveSrc(ctx.dir(), String(current.attrs.src ?? ""));
          if (target.closest("[data-open]") && "file" in r) ctx.open(r.file);
          if (target.closest("[data-get]") && "web" in r) {
            ctx.message("Saving the image\u2026");
            void attach.url(r.web).then((paths) => {
              const p = paths[0];
              const pos = getPos();
              if (!p || typeof pos !== "number" || editor.isDestroyed) return;
              editor.view.dispatch(
                editor.state.tr.setNodeMarkup(pos, void 0, {
                  ...current.attrs,
                  src: relPath(ctx.dir(), p)
                })
              );
            });
          }
        });
        return {
          dom,
          update: (n) => {
            if (n.type !== current.type) return false;
            const changed = n.attrs.src !== current.attrs.src || n.attrs.alt !== current.attrs.alt;
            current = n;
            if (changed) paint(n);
            return true;
          },
          stopEvent: (e) => !!e.target.closest("button,video"),
          ignoreMutation: () => true
        };
      };
    }
  }).configure({ inline: true, allowBase64: false });
}

// src/scribe.ts
import { Extension } from "@tiptap/core";
import { Plugin, PluginKey } from "@tiptap/pm/state";
import { Decoration, DecorationSet } from "@tiptap/pm/view";
var key = new PluginKey("npgScribe");
var ATOM = "\uFFFC";
var PAUSE_MS = 700;
var CACHE_MAX = 2e3;
function plainText(block) {
  let s = "";
  block.forEach((child) => {
    if (child.isText) s += child.text ?? "";
    else if (child.type.name === "hardBreak") s += "\n";
    else s += ATOM.repeat(child.nodeSize);
  });
  return s;
}
function issueAt(state, pos) {
  const set = key.getState(state);
  const found = set?.find(pos, pos, (spec) => !!spec.issue)[0];
  if (!found) return null;
  return { from: found.from, to: found.to, issue: found.spec.issue };
}
function clearIssue(state, pos, ignore = false) {
  const set = key.getState(state);
  const isIssue = (spec) => !!spec.issue;
  const hit = set?.find(pos, pos, isIssue)[0];
  if (!set || !hit) return null;
  const words = state.doc.textBetween(hit.from, hit.to);
  let drop = [hit];
  if (ignore) {
    ;
    key.get(state)?.spec.ignored?.add(words);
    drop = set.find(void 0, void 0, isIssue).filter((d) => state.doc.textBetween(d.from, d.to) === words);
  }
  return state.tr.setMeta(key, set.remove(drop)).setMeta("addToHistory", false);
}
function scribeExtension(check) {
  return Extension.create({
    name: "npgScribe",
    addProseMirrorPlugins() {
      const cache = /* @__PURE__ */ new Map();
      const ignored = /* @__PURE__ */ new Set();
      return [
        new Plugin({
          key,
          ignored,
          state: {
            init: () => DecorationSet.empty,
            apply: (tr, set) => {
              const next = tr.getMeta(key);
              return next ?? set.map(tr.mapping, tr.doc);
            }
          },
          props: {
            decorations: (state) => key.getState(state)
          },
          view: (view) => {
            let timer;
            let generation = 0;
            let live = true;
            const run = async () => {
              const mine = ++generation;
              const doc = view.state.doc;
              const blocks = [];
              doc.descendants((node, pos) => {
                if (!node.isTextblock) return true;
                if (!node.type.spec.code) blocks.push({ pos, text: plainText(node) });
                return false;
              });
              const decorations = [];
              for (const b of blocks) {
                if (!b.text.trim()) continue;
                let issues = cache.get(b.text);
                if (!issues) {
                  try {
                    issues = await check(b.text);
                  } catch {
                    issues = [];
                  }
                  if (!live || mine !== generation) return;
                  if (cache.size > CACHE_MAX) cache.clear();
                  cache.set(b.text, issues);
                }
                for (const issue of issues) {
                  const [s, e] = issue.span;
                  if (!(s >= 0 && e > s && e <= b.text.length) || b.text.slice(s, e).includes(ATOM))
                    continue;
                  if (ignored.has(b.text.slice(s, e))) continue;
                  decorations.push(
                    Decoration.inline(
                      b.pos + 1 + s,
                      b.pos + 1 + e,
                      {
                        class: "npg-issue",
                        "data-cat": issue.category,
                        // A one- or two-letter mark ('i') is too short to see as a line.
                        ...e - s <= 2 ? { "data-short": "" } : {}
                      },
                      { issue }
                    )
                  );
                }
              }
              if (!live || mine !== generation || view.state.doc !== doc) return;
              view.dispatch(
                view.state.tr.setMeta(key, DecorationSet.create(doc, decorations)).setMeta("addToHistory", false)
              );
            };
            const schedule = () => {
              clearTimeout(timer);
              generation++;
              timer = setTimeout(() => void run(), PAUSE_MS);
            };
            schedule();
            return {
              update: (v, prev) => {
                if (!prev.doc.eq(v.state.doc)) schedule();
              },
              destroy: () => {
                live = false;
                clearTimeout(timer);
              }
            };
          }
        })
      ];
    }
  });
}

// src/toc.ts
import { Node as Node2, mergeAttributes as mergeAttributes2 } from "@tiptap/core";
var esc3 = (s) => s.replace(
  /[&<>"']/g,
  (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c] ?? c
);
var rawOf2 = (node) => String(node.attrs?.raw ?? "");
var LINE = /^ {0,3}\[toc\][ \t]*(?:\n|$)/i;
function TocBlock(host) {
  return Node2.create({
    name: "toc",
    group: "block",
    atom: true,
    selectable: true,
    draggable: true,
    addAttributes: () => ({
      raw: {
        default: "[TOC]",
        parseHTML: (el) => el.getAttribute("data-raw") ?? "[TOC]",
        renderHTML: (attrs) => ({ "data-raw": String(attrs.raw ?? "") })
      }
    }),
    parseHTML: () => [{ tag: "nav[data-toc]" }],
    renderHTML: ({ HTMLAttributes }) => [
      "nav",
      mergeAttributes2(HTMLAttributes, { "data-toc": "" })
    ],
    renderText: ({ node }) => rawOf2(node),
    renderMarkdown: (node) => rawOf2(node),
    markdownTokenName: "toc",
    markdownTokenizer: {
      name: "toc",
      level: "block",
      // Required: without `start` every paragraph is probed with a new Lexer (see Callout).
      start: (src) => {
        const m = /^ {0,3}\[toc\][ \t]*$/im.exec(src);
        return m ? m.index : -1;
      },
      tokenize: (src) => {
        const m = LINE.exec(src);
        return m ? { type: "toc", raw: m[0] } : void 0;
      }
    },
    parseMarkdown: (token) => ({
      type: "toc",
      attrs: { raw: (token.raw ?? "[TOC]").replace(/\r?\n$/, "") }
    }),
    addNodeView() {
      return ({ node }) => {
        const dom = document.createElement("nav");
        dom.className = "npg-toc";
        dom.dataset.toc = "";
        dom.contentEditable = "false";
        dom.setAttribute("aria-label", "Table of contents");
        const paint = () => {
          const items = host.items();
          const top = Math.min(...items.map((h) => h.level));
          dom.innerHTML = '<div class="npg-toc-h">Contents</div>' + (items.length ? items.map(
            (h, i) => `<button data-toc-i="${i}" data-depth="${Math.min(5, h.level - top)}">${esc3(h.text)}</button>`
          ).join("") : "<p>Headings you add show here</p>");
        };
        dom.addEventListener("mousedown", (e) => {
          const b = e.target.closest("[data-toc-i]");
          if (!b) return;
          e.preventDefault();
          host.go(Number(b.dataset.tocI));
        });
        host.views.add(paint);
        paint();
        return {
          dom,
          update: (n) => {
            if (n.type !== node.type) return false;
            node = n;
            paint();
            return true;
          },
          stopEvent: (e) => e.type !== "dragstart" && e.target instanceof Element && !!e.target.closest("[data-toc-i]"),
          ignoreMutation: () => true,
          destroy: () => {
            host.views.delete(paint);
          }
        };
      };
    }
  });
}

// src/index.ts
var LINK_QUERY = /\[\[((?:[^[\]\n]|\[[^[\]\n]*\])*(?:\[[^[\]\n]*)?)$/;
async function pageCopy(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}
var FALLBACK = "Opened as Markdown to keep it intact";
var CHANGE_MS = 120;
var esc4 = (s) => s.replace(
  /[&<>"']/g,
  (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c] ?? c
);
var BLOCKS = [
  {
    k: "text",
    t: "Text",
    d: "Plain writing",
    w: "paragraph p",
    ic: "T",
    turn: true,
    run: (c) => c.setParagraph()
  },
  {
    k: "h1",
    t: "Heading 1",
    d: "Big section title",
    w: "title h1 #",
    ic: "H1",
    turn: true,
    run: (c) => c.setHeading({ level: 1 })
  },
  {
    k: "h2",
    t: "Heading 2",
    d: "Medium section title",
    w: "subtitle h2 ##",
    ic: "H2",
    turn: true,
    run: (c) => c.setHeading({ level: 2 })
  },
  {
    k: "h3",
    t: "Heading 3",
    d: "Small section title",
    w: "h3 ###",
    ic: "H3",
    turn: true,
    run: (c) => c.setHeading({ level: 3 })
  },
  {
    k: "ul",
    t: "Bulleted list",
    d: "A simple list",
    w: "bullet unordered ul -",
    ic: "\u2022",
    turn: true,
    run: (c) => c.setParagraph().toggleBulletList()
  },
  {
    k: "ol",
    t: "Numbered list",
    d: "A list with numbers",
    w: "ordered number ol 1.",
    ic: "1.",
    turn: true,
    run: (c) => c.setParagraph().toggleOrderedList()
  },
  {
    k: "todo",
    t: "To-do list",
    d: "Things to tick off",
    w: "task checkbox check todo []",
    ic: "\u2610",
    turn: true,
    run: (c) => c.setParagraph().toggleTaskList()
  },
  {
    k: "quote",
    t: "Quote",
    d: "A quotation, set apart",
    w: "blockquote >",
    ic: "\u275D",
    turn: true,
    run: (c) => c.setParagraph().toggleBlockquote()
  },
  {
    k: "callout",
    t: "Callout",
    d: "A note set apart, Obsidian style",
    w: "callout admonition note tip warning",
    ic: "!",
    run: (c) => c.insertContent({
      type: "callout",
      attrs: { head: "> [!note]" },
      content: [{ type: "paragraph" }]
    })
  },
  {
    k: "code",
    t: "Code",
    d: "A block of code",
    w: "codeblock pre ```",
    ic: "</>",
    turn: true,
    run: (c) => c.setParagraph().toggleCodeBlock()
  },
  {
    k: "hr",
    t: "Divider",
    d: "A line between sections",
    w: "hr rule separator line ---",
    ic: "\u2014",
    run: (c) => c.setHorizontalRule()
  },
  {
    k: "page",
    t: "Link to page",
    d: "Link another note",
    w: "page note link wiki mention [[",
    ic: "[[",
    ask: "page"
  },
  {
    k: "toc",
    t: "Table of contents",
    d: "The headings, kept current",
    w: "toc contents outline",
    ic: "\u2261",
    run: (c) => c.insertContent({ type: "toc", attrs: { raw: TOC_MARKER } })
  },
  {
    k: "table",
    t: "Table",
    d: "Rows and columns",
    w: "grid columns rows",
    ic: "\u25A6",
    run: (c) => c.insertTable({ rows: 3, cols: 3, withHeaderRow: true })
  },
  {
    k: "media",
    t: "Image or video",
    d: "From this computer",
    w: "image picture photo video movie upload",
    ic: "\u25A3",
    svg: ICON.image,
    pick: "media"
  },
  {
    k: "weblink",
    t: "Image from a link",
    d: "Saved into this note",
    w: "image url web download embed",
    ic: "\u21E3",
    svg: ICON.image,
    ask: "image"
  },
  {
    k: "file",
    t: "File",
    d: "Any file, copied in",
    w: "attach attachment pdf upload",
    ic: "\u2398",
    svg: ICON.file,
    pick: "file"
  },
  { k: "link", t: "Web link", d: "A web address", w: "url href web", ic: "\u2197", svg: ICON.link, ask: "link" }
];
var BLOCK_ACTIONS = [
  { k: "dup", t: "Duplicate", ic: "\u29C9" },
  { k: "copy", t: "Copy as Markdown", ic: "\u2398" },
  { k: "del", t: "Delete", ic: "\u2715" },
  { k: "turn", t: "Turn into\u2026", ic: "\u21BB" }
];
var MARKS = [
  ["bold", "<b>B</b>", "Bold (\u2318B)"],
  ["italic", "<i>I</i>", "Italic (\u2318I)"],
  ["strike", "<s>S</s>", "Strikethrough (\u21E7\u2318S)"],
  ["code", "<code>&lt;/&gt;</code>", "Code (\u2318E)"]
];
var TABLE = [
  ["+ Row", "", (c) => c.addRowAfter()],
  ["+ Column", "", (c) => c.addColumnAfter()],
  ["\u2212 Row", "", (c) => c.deleteRow()],
  ["\u2212 Column", "", (c) => c.deleteColumn()],
  ["Header row", "", (c) => c.toggleHeaderRow()],
  ["Delete table", "bad", (c) => c.deleteTable()]
];
var LISTS = ["bulletList", "orderedList", "taskList"];
var IS_MAC = typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform);
function linkModifier(e) {
  return IS_MAC ? e.metaKey && !e.ctrlKey : e.ctrlKey && !e.metaKey;
}
function createPageView(options) {
  const blockHint = (b) => b.k === "media" ? `From this ${options.device ?? "computer"}` : b.d;
  const blocked = cannotHold(options.text);
  if (blocked) {
    options.onCannotHold(blocked);
    return null;
  }
  injectStyle(options.styleNonce);
  setMediaUrl(options.mediaUrl ?? null);
  const copy = options.copy ?? pageCopy;
  const el = document.createElement("div");
  el.className = "npage";
  el.innerHTML = `<div class="npg-in"></div><div class="npg-h" hidden><button class="npg-add" title="Add a block below (\u2325-click: above)" aria-label="Add a block">${ICON.plus}</button><button class="npg-grip" draggable="true" title="Drag to move \xB7 click for options" aria-label="Move or change this block">${ICON.grip}</button></div><div class="npg-pop npg-bub" hidden></div><div class="npg-pop npg-menu" hidden></div><div class="npg-pop npg-tbl" hidden></div><div class="npg-pop npg-lnk" hidden></div><div class="npg-pop npg-cmp" role="listbox" aria-label="Notes" hidden></div><div class="npg-pop npg-fix" hidden></div>`;
  options.host.appendChild(el);
  const q = (s) => el.querySelector(s);
  const $in = q(".npg-in");
  const $h = q(".npg-h");
  const $bub = q(".npg-bub");
  const $menu = q(".npg-menu");
  const $tbl = q(".npg-tbl");
  const $lnk = q(".npg-lnk");
  const $cmp = q(".npg-cmp");
  const $fix = q(".npg-fix");
  const ctx = { dir: options.dir, open: options.open, message: options.message };
  const toc = { items: () => tocItems(), go: (i) => goToc(i), views: /* @__PURE__ */ new Set() };
  const attach = attachments(options.dir, options.message, options.attachments);
  let quiet = true;
  let edited = false;
  let changeT;
  let state = null;
  let lastText = options.text;
  const editor = new Editor({
    element: $in,
    extensions: [
      StarterKit.configure({
        link: { openOnClick: false, autolink: true, linkOnPaste: true, defaultProtocol: "https" },
        underline: false
      }),
      // Its own marked per editor: the shared one would gain this view's parsers on every open.
      Markdown.configure({
        marked: new Marked()
      }),
      Table.configure({ resizable: false }),
      TableRow,
      TableHeader,
      TableCell,
      TaskList,
      TaskItem.configure({ nested: true }),
      MediaImage(ctx, attach),
      ...obsidianNodes(ctx),
      TocBlock(toc),
      Placeholder.configure({
        placeholder: ({ node, editor: e }) => node.type.name === "heading" ? `Heading ${String(node.attrs.level)}` : e.isEmpty ? "Write something, or type / for blocks" : "Type / for blocks"
      }),
      ...options.checkText ? [scribeExtension(options.checkText)] : []
    ],
    content: "",
    editorProps: {
      // A document draws no focus frame: the caret marks focus (core main.css, data-focus-surface).
      attributes: {
        spellcheck: options.checkText ? "false" : "true",
        class: "npg-doc",
        "aria-label": "Page",
        "data-focus-surface": ""
      },
      handleKeyDown: (_view, e) => keyDown(e),
      handlePaste: (_view, e) => paste(e),
      handleDrop: (_view, e) => drop(e),
      handleClick: (_view, pos, e) => click(pos, e),
      clipboardTextSerializer: (slice) => copyText(slice)
    },
    onUpdate: ({ transaction }) => {
      if (quiet || !transaction.docChanged) return;
      edited = true;
      clearTimeout(changeT);
      changeT = setTimeout(flush, CHANGE_MS);
    },
    onSelectionUpdate: () => {
      if (quiet) return;
      bubble();
      slashCheck();
      completeCheck();
      tableBar();
    },
    onBlur: () => {
      flush();
      setTimeout(() => {
        if (!el.contains(document.activeElement)) {
          $bub.hidden = true;
          closeMenu();
          closeComplete();
        }
      }, 150);
    }
  });
  editor.view.dom.addEventListener(
    "mousedown",
    (e) => {
      const box = e.target.closest?.('ul[data-type="taskList"] > li > label > input');
      const item = box?.closest("li")?.querySelector(":scope > div");
      if (!item) return;
      const { view: view2 } = editor;
      const at = view2.posAtDOM(item, 0);
      view2.dispatch(view2.state.tr.setSelection(TextSelection.near(view2.state.doc.resolve(at))));
    },
    true
  );
  editor.on("update", () => {
    if (quiet) return;
    slashCheck();
    completeCheck();
    tableBar();
  });
  const view = editor.view;
  const codec = editor.markdown;
  const serialize = codec ? nodeSerializer(codec) : null;
  function load(text) {
    if (!codec || !serialize) return false;
    state = null;
    const { map, nodes } = buildNodes(codec, editor.schema, text);
    const tr = editor.state.tr.replaceWith(
      0,
      editor.state.doc.content.size,
      Fragment.fromArray(nodes)
    );
    tr.setMeta("addToHistory", false).setMeta("preventUpdate", true).setMeta("preventAutolink", true);
    const was = quiet;
    quiet = true;
    try {
      view.dispatch(tr);
    } finally {
      quiet = was;
    }
    state = loadedFrom(editor.state.doc, map, text, serialize);
    return state !== null;
  }
  function flush() {
    clearTimeout(changeT);
    if (!edited || editor.isDestroyed || !state || !serialize) return;
    edited = false;
    const text = compose(state, editor.state.doc, serialize);
    if (text === lastText) return;
    lastText = text;
    for (const paint of toc.views) paint();
    options.onChange(text);
  }
  function set(markdown) {
    if (markdown === lastText && state) return;
    const reason = cannotHold(markdown);
    if (reason) {
      options.onCannotHold(reason);
      return;
    }
    edited = false;
    clearTimeout(changeT);
    const { from } = editor.state.selection;
    lastText = markdown;
    if (!load(markdown)) {
      options.onCannotHold(FALLBACK);
      return;
    }
    try {
      editor.commands.setTextSelection(
        Math.min(from, Math.max(0, editor.state.doc.content.size - 1))
      );
    } catch {
    }
  }
  function leafText(node) {
    if (node.type.name === "hardBreak") return "\n";
    return typeof node.attrs.raw === "string" ? node.attrs.raw : "";
  }
  function copyText(slice) {
    const c = slice.content;
    const plain = () => c.textBetween(0, c.size, "\n\n", leafText);
    const first = c.firstChild;
    if (!codec || c.childCount === 1 && first && (first.isTextblock || first.isInline))
      return plain();
    try {
      return codec.serialize({ type: "doc", content: c.toJSON() ?? [] });
    } catch {
      return plain();
    }
  }
  function place(paths, pos) {
    if (!paths.length || editor.isDestroyed) return;
    const dir = options.dir();
    const nodes = paths.map((p) => {
      const name = baseName(p);
      return IMAGE.test(p) || VIDEO.test(p) ? {
        type: "paragraph",
        content: [
          { type: "image", attrs: { src: relPath(dir, p), alt: name.replace(/\.\w+$/, "") } }
        ]
      } : {
        type: "paragraph",
        content: [
          {
            type: "text",
            text: name,
            marks: [{ type: "link", attrs: { href: relPath(dir, p) } }]
          }
        ]
      };
    });
    const at = Math.min(pos ?? editor.state.selection.to, editor.state.doc.content.size);
    editor.chain().focus().insertContentAt(at, nodes).run();
  }
  function afterBlock(pos) {
    const $p = editor.state.doc.resolve(Math.min(pos, editor.state.doc.content.size));
    return $p.depth > 0 ? $p.after(1) : pos;
  }
  async function attachFiles(files, pos) {
    const onDisk = [];
    const out = [];
    for (const f of files) {
      let p = "";
      try {
        p = options.filePath?.(f) ?? "";
      } catch {
        p = "";
      }
      if (p) onDisk.push(p);
      else out.push(...await attach.data(pastedName(f), await readBase64(f)));
    }
    if (onDisk.length) out.push(...await attach.files(onDisk));
    place(out, pos);
  }
  function paste(e) {
    const files = [...e.clipboardData?.files ?? []];
    if (files.length) {
      e.preventDefault();
      void attachFiles(files, editor.state.selection.from);
      return true;
    }
    const text = e.clipboardData?.getData("text/plain") ?? "";
    const html = e.clipboardData?.getData("text/html");
    if (!html && /\n/.test(text) && /(^|\n)(#{1,6} |[-*+] |\d+[.)] |> |```|\|.*\||!?\[\[)/.test(text) && !editor.isActive("codeBlock")) {
      e.preventDefault();
      editor.chain().focus().insertContent(text, { contentType: "markdown" }).run();
      return true;
    }
    return false;
  }
  function drop(e) {
    const files = [...e.dataTransfer?.files ?? []];
    if (!files.length) return false;
    e.preventDefault();
    const at = view.posAtCoords({ left: e.clientX, top: e.clientY });
    void attachFiles(files, afterBlock(at ? at.pos : editor.state.doc.content.size));
    return true;
  }
  function click(pos, e) {
    const t = e.target;
    const issue = t.closest(".npg-issue");
    if (issue && options.checkText) return showFix(pos, issue);
    const wl = t.closest("[data-wikilink], .npg-embed .npg-chip");
    if (wl) {
      const atom = wl.closest("[data-wikilink], [data-embed]") ?? wl;
      const near = view.posAtDOM(atom, 0);
      const at = [near, near - 1, pos, pos - 1].find(
        (p) => p >= 0 && /^(wikilink|embed)$/.test(editor.state.doc.nodeAt(p)?.type.name ?? "")
      ) ?? -1;
      const node = at >= 0 ? editor.state.doc.nodeAt(at) : null;
      const raw = typeof node?.attrs.raw === "string" ? node.attrs.raw : "";
      if (!raw || !node) return false;
      if (e.altKey && editor.isEditable) {
        view.dispatch(editor.state.tr.replaceWith(at, at + node.nodeSize, editor.schema.text(raw)));
        return true;
      }
      const { target, sub } = wikiParts(raw);
      options.open(`[[${target}${sub ? `#${sub}` : ""}]]`);
      return true;
    }
    const a = t.closest("a[href]");
    if (!a || e.shiftKey || e.altKey) return false;
    e.preventDefault();
    follow(a.getAttribute("href") ?? "");
    return true;
  }
  function follow(href) {
    const r = resolveSrc(options.dir(), href);
    if ("web" in r) {
      if (/^(https?|mailto):/i.test(r.web)) options.open(r.web);
    } else options.open(r.file);
  }
  function insertWiki(insert2, range, label = "") {
    const inner = insert2.replace(/^\[\[|\]\]$/g, "");
    const target = label ? inner.split("|")[0] ?? inner : inner;
    const raw = `[[${target}${label && label !== target ? `|${label}` : ""}]]`;
    editor.chain().focus().insertContentAt(range, { type: "wikilink", attrs: { raw } }).run();
  }
  async function createAndLink(name, range, label = "") {
    const target = await options.create?.(name).catch(() => null);
    if (!target || editor.isDestroyed) return;
    insertWiki(target, range, label);
  }
  const looksWeb = (v) => /^(https?:|mailto:|www\.|\/|\.{1,2}\/|~\/)/i.test(v) || /^[\w.+-]+\.[a-z]{2,}(\/\S*)?$/i.test(v) && !/\.md$/i.test(v);
  function linkBox(mode = "any") {
    const cur = String(editor.getAttributes("link").href ?? "");
    if (editor.isActive("link")) editor.chain().extendMarkRange("link").run();
    const sel = editor.state.selection;
    const wiki = sel instanceof NodeSelection && sel.node.type.name === "wikilink" ? wikiParts(String(sel.node.attrs.raw ?? "")) : null;
    const { from, to } = sel;
    const oneBlock = sel.$from.sameParent(sel.$to);
    const label = wiki ? wiki.alias : oneBlock ? editor.state.doc.textBetween(from, to) : "";
    const range = oneBlock || wiki ? { from, to } : { from: to, to };
    const first = wiki ? `${wiki.target}${wiki.sub ? `#${wiki.sub}` : ""}` : cur;
    const at = view.coordsAtPos(from);
    $bub.hidden = true;
    pop($lnk, at, true);
    $lnk.classList.add("npg-pick");
    $lnk.innerHTML = `<input role="combobox" aria-expanded="true" aria-controls="npg-lnk-list" aria-label="Link to" placeholder="${mode === "web" ? "Paste a link, or a path to a file" : "Search notes, or paste a link"}" spellcheck="false" value="${esc4(first)}"><div id="npg-lnk-list" role="listbox" aria-label="Links"></div>` + (cur ? '<button class="npg-rm" data-l="rm">Remove link</button>' : "");
    const inp = $lnk.querySelector("input");
    const $list = $lnk.querySelector("[role=listbox]");
    if (!inp || !$list) return;
    inp.focus();
    inp.select();
    let list = [];
    let i = 0;
    let seq = 0;
    const paint = () => {
      $list.innerHTML = list.map(
        (o, n) => `<button role="option" aria-selected="${n === i}" data-o="${n}" class="${n === i ? "on" : ""}"><span class="npg-oi">${o.kind === "web" ? ICON.web : o.kind === "create" ? ICON.plus : ICON.file}</span><span class="npg-ot">${esc4(o.label)}</span></button>`
      ).join("");
      showOn($list);
    };
    const search = async () => {
      const v = inp.value.trim();
      const mine = ++seq;
      const web = v && (mode === "web" || mode === "any" && looksWeb(v)) ? [{ kind: "web", label: `Link to ${v}`, value: v }] : [];
      let notes = [];
      if (mode !== "web" && options.complete && !(web.length && /^[a-z]+:/i.test(v)))
        notes = (await options.complete(v).catch(() => [])).slice(0, 12).map((c) => ({ kind: "note", label: c.label, value: c.insert }));
      if (mine !== seq || $lnk.hidden) return;
      const exact = notes.some((n) => n.label.toLowerCase() === v.toLowerCase());
      const make = v && mode !== "web" && options.create && !exact && !v.includes("#") && !web.length ? [{ kind: "create", label: `Create note \u2018${v}\u2019`, value: v }] : [];
      list = [...web, ...notes, ...make];
      i = 0;
      paint();
      pop($lnk, at, true);
    };
    const done = (o) => {
      seq++;
      $lnk.hidden = true;
      $lnk.classList.remove("npg-pick");
      const c = editor.chain().focus().setTextSelection({ from, to });
      if (!o) {
        c.run();
        return;
      }
      if (o.kind === "note") return insertWiki(o.value, range, label);
      if (o.kind === "create") {
        c.run();
        void createAndLink(o.value, range, label);
        return;
      }
      const v = o.value;
      const href = /^[\w.+-]+\.[a-z]{2,}(\/|$)/i.test(v) && !v.includes(" ") ? `https://${v}` : v;
      if (from === to || wiki)
        c.insertContentAt(range, {
          type: "text",
          text: label || v,
          marks: [{ type: "link", attrs: { href } }]
        }).run();
      else c.extendMarkRange("link").setLink({ href }).run();
    };
    inp.oninput = () => void search();
    inp.onkeydown = (e) => {
      e.stopPropagation();
      const n = list.length;
      if ((e.key === "ArrowDown" || e.key === "ArrowUp") && n) {
        e.preventDefault();
        i = (i + (e.key === "ArrowDown" ? 1 : -1) + n) % n;
        paint();
      } else if (e.key === "Enter") {
        e.preventDefault();
        if (!inp.value.trim() && cur) {
          done(null);
          editor.chain().focus().extendMarkRange("link").unsetLink().run();
          return;
        }
        const o = list[i];
        if (o) done(o);
      } else if (e.key === "Escape") {
        e.preventDefault();
        done(null);
      }
    };
    $lnk.onmousedown = (e) => {
      const t = e.target;
      if (t.closest("[data-l=rm]")) {
        e.preventDefault();
        done(null);
        editor.chain().focus().extendMarkRange("link").unsetLink().run();
        return;
      }
      const b = t.closest("[data-o]");
      if (!b) return;
      e.preventDefault();
      done(list[Number(b.dataset.o)] ?? null);
    };
    void search();
  }
  function headings() {
    const out = [];
    editor.state.doc.forEach((node, pos) => {
      if (node.type.name === "heading") out.push({ pos, node });
    });
    return out;
  }
  function tocPlaces() {
    const entries = tableOfContents(lastText);
    const heads = headings();
    const used = /* @__PURE__ */ new Set();
    const skip = heads.length === entries.length + 1 ? 1 : 0;
    const aligned = heads.length - skip === entries.length;
    return entries.map((e, n) => {
      const byKey = heads.find((h2) => !used.has(h2.pos) && headingKey(h2.node.textContent) === e.key);
      const h = byKey ?? (aligned ? heads[n + skip] : void 0);
      if (h) used.add(h.pos);
      return {
        item: { level: e.level, text: h?.node.textContent || e.text },
        key: e.key,
        pos: h ? h.pos : -1
      };
    });
  }
  function tocItems() {
    return tocPlaces().map((p) => p.item);
  }
  function goTo(pos) {
    const node = pos >= 0 ? editor.state.doc.nodeAt(pos) : null;
    if (node?.type.name !== "heading") return false;
    editor.chain().focus().setTextSelection(pos + node.nodeSize - 1).run();
    const dom = view.nodeDOM(pos);
    if (dom instanceof HTMLElement) {
      const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      dom.scrollIntoView({ block: "start", behavior: still ? "auto" : "smooth" });
    }
    return true;
  }
  function goToc(i) {
    flush();
    goTo(tocPlaces()[i]?.pos ?? -1);
  }
  function reveal(heading) {
    flush();
    const key2 = headingKey(heading);
    const h = headings().find((x) => headingKey(x.node.textContent) === key2) ?? headings().find((x) => x.pos === tocPlaces().find((p) => p.key === key2)?.pos);
    return h ? goTo(h.pos) : false;
  }
  let hoverT;
  let hoverA = null;
  $in.addEventListener("mouseover", (e) => {
    const a = e.target.closest("a[href]");
    if (a === hoverA) return;
    clearTimeout(hoverT);
    hoverA = a;
    if (!a) {
      hoverT = setTimeout(() => {
        if (!$lnk.matches(":hover") && !$lnk.querySelector("input")) $lnk.hidden = true;
      }, 300);
      return;
    }
    hoverT = setTimeout(() => {
      if ($lnk.querySelector("input") && !$lnk.hidden) return;
      const r = a.getBoundingClientRect();
      const href = a.getAttribute("href") ?? "";
      $lnk.innerHTML = `<span class="npg-url" title="${esc4(href)}">${esc4(href)}</span><button data-l="open">Open</button>${editor.isEditable ? '<button data-l="edit">Edit</button>' : ""}<button data-l="copy">Copy</button>`;
      $lnk.classList.remove("npg-pick");
      pop($lnk, { left: r.left, bottom: r.bottom, top: r.top }, true);
      $lnk.onmousedown = (ev) => {
        const b = ev.target.closest("[data-l]");
        if (!b) return;
        ev.preventDefault();
        if (b.dataset.l === "open") follow(href);
        else if (b.dataset.l === "copy") {
          void copy(href).then(
            (ok) => options.message(ok ? "Copied the link" : "Couldn\u2019t copy the link", !ok)
          );
          $lnk.hidden = true;
        } else {
          editor.chain().focus().setTextSelection(view.posAtDOM(a, 0)).run();
          linkBox("web");
        }
      };
    }, 350);
  });
  function bubble() {
    const s = editor.state.selection;
    if (s.empty || s instanceof NodeSelection || editor.isActive("codeBlock") || s.$from.parent.type.spec.code || !editor.isFocused || !editor.isEditable) {
      $bub.hidden = true;
      return;
    }
    const kind = [1, 2, 3].find((level) => editor.isActive("heading", { level }));
    $bub.innerHTML = ["text", "h1", "h2", "h3"].map(
      (k) => `<button data-b="${k}" class="${(kind ? `h${kind}` : "text") === k ? "on" : ""}">${k === "text" ? "Text" : k.toUpperCase()}</button>`
    ).join("") + "<i></i>" + MARKS.map(
      ([m, l, t]) => `<button data-b="${m}" title="${t}" class="${editor.isActive(m) ? "on" : ""}">${l}</button>`
    ).join("") + `<i></i><button data-b="link" title="Link (\u2318K)" class="${editor.isActive("link") ? "on" : ""}">Link</button>`;
    const a = view.coordsAtPos(s.from);
    const b = view.coordsAtPos(s.to);
    pop(
      $bub,
      { left: Math.min(a.left, b.left), top: Math.min(a.top, b.top), bottom: a.bottom },
      false
    );
  }
  $bub.addEventListener("mousedown", (e) => {
    const b = e.target.closest("[data-b]");
    if (!b) return;
    e.preventDefault();
    const k = b.dataset.b ?? "";
    const c = editor.chain().focus();
    if (k === "link") return linkBox();
    if (k === "text") c.setParagraph().run();
    else if (/^h[1-3]$/.test(k)) c.toggleHeading({ level: Number(k[1]) }).run();
    else c.toggleMark(k).run();
    bubble();
  });
  const M = {
    open: false,
    from: 0,
    list: [],
    i: 0,
    mode: "slash",
    pos: 0
  };
  function slashCheck() {
    if (M.mode !== "slash" && M.open) return;
    const s = editor.state.selection;
    if (!s.empty || editor.isActive("codeBlock") || !editor.isEditable) return closeMenu();
    const $p = s.$from;
    const before = $p.parent.textBetween(0, $p.parentOffset, "\n", "\uFFFC");
    const m = before.match(/(^|\s)\/([\p{L}\p{N} ]{0,24})$/u);
    const query = m?.[2];
    if (!m || query === void 0 || / {2}/.test(query)) return closeMenu();
    M.from = s.from - query.length - 1;
    showMenu("slash", query);
  }
  function showMenu(mode, query, at) {
    M.mode = mode;
    M.open = true;
    const words = query.toLowerCase().trim().split(/\s+/).filter(Boolean);
    M.list = mode === "block" ? BLOCK_ACTIONS : BLOCKS.filter(
      (b) => (mode !== "turn" || b.turn) && words.every((w) => `${b.t} ${b.w ?? ""}`.toLowerCase().includes(w))
    );
    if (!M.list.length) return closeMenu();
    M.i = Math.min(M.i, M.list.length - 1);
    $menu.innerHTML = (mode === "turn" ? '<div class="npg-mh">Turn into</div>' : mode === "slash" ? '<div class="npg-mh">Blocks</div>' : "") + M.list.map(
      (b, i) => `<button data-m="${i}" class="${i === M.i ? "on" : ""}"><span class="ic">${b.svg ?? esc4(b.ic)}</span><span><b>${esc4(b.t)}</b>${blockHint(b) ? `<em>${esc4(blockHint(b) ?? "")}</em>` : ""}</span></button>`
    ).join("");
    pop($menu, at ?? view.coordsAtPos(editor.state.selection.from), true);
    showOn($menu);
  }
  function closeMenu() {
    if (!M.open) return;
    M.open = false;
    M.i = 0;
    $menu.hidden = true;
  }
  function pick(i) {
    const b = M.list[i];
    if (!b) return;
    const mode = M.mode;
    closeMenu();
    if (mode === "block") {
      const pos = M.pos;
      const node = editor.state.doc.nodeAt(pos);
      if (!node) return;
      if (b.k === "del")
        editor.chain().focus().deleteRange({ from: pos, to: pos + node.nodeSize }).run();
      else if (b.k === "dup")
        editor.chain().focus().insertContentAt(pos + node.nodeSize, node.toJSON()).run();
      else if (b.k === "copy") {
        const md = serialize ? serialize(node) : node.textContent;
        void copy(md).then(
          (ok) => options.message(ok ? "Copied the block" : "Couldn\u2019t copy the block", !ok)
        );
      } else {
        if (!node.isTextblock && !LISTS.includes(node.type.name) && node.type.name !== "blockquote")
          return;
        editor.chain().focus().setTextSelection(pos + 1).run();
        showMenu("turn", "", view.coordsAtPos(pos + 1));
      }
      return;
    }
    const c = editor.chain().focus();
    if (mode === "slash") c.deleteRange({ from: M.from, to: editor.state.selection.from });
    if (b.pick) {
      c.run();
      const pos = editor.state.selection.from;
      void attach.pick(b.pick === "media").then((paths) => place(paths, pos));
      return;
    }
    if (b.ask === "link" || b.ask === "page") {
      c.run();
      return linkBox(b.ask === "link" ? "web" : "page");
    }
    if (b.ask === "image") {
      c.run();
      return urlBox();
    }
    b.run?.(c).run();
  }
  function urlBox() {
    $lnk.classList.remove("npg-pick");
    pop($lnk, view.coordsAtPos(editor.state.selection.from), true);
    $lnk.innerHTML = '<input placeholder="Paste the image or video\u2019s address" spellcheck="false">';
    const inp = $lnk.querySelector("input");
    const pos = editor.state.selection.from;
    if (!inp) return;
    inp.focus();
    inp.onkeydown = (e) => {
      e.stopPropagation();
      if (e.key === "Escape") {
        $lnk.hidden = true;
        editor.commands.focus();
      }
      if (e.key !== "Enter") return;
      e.preventDefault();
      $lnk.hidden = true;
      const v = inp.value.trim();
      if (!v) return;
      options.message("Saving the image\u2026");
      void attach.url(/^https?:/i.test(v) ? v : `https://${v}`).then((paths) => place(paths, pos));
    };
  }
  $menu.addEventListener("mousedown", (e) => {
    const b = e.target.closest("[data-m]");
    if (!b) return;
    e.preventDefault();
    pick(Number(b.dataset.m));
  });
  $menu.addEventListener("mousemove", (e) => {
    const b = e.target.closest("[data-m]");
    if (!b || Number(b.dataset.m) === M.i) return;
    M.i = Number(b.dataset.m);
    for (const x of $menu.querySelectorAll("[data-m]")) x.classList.toggle("on", x === b);
  });
  const C = {
    open: false,
    from: 0,
    to: 0,
    list: [],
    i: 0,
    seq: 0,
    query: null
  };
  function completeCheck() {
    const complete = options.complete;
    if (!complete || !editor.isEditable) return;
    const s = editor.state.selection;
    const $p = s.$from;
    const before = s.empty && !$p.parent.type.spec.code ? $p.parent.textBetween(0, $p.parentOffset, "\n", "\uFFFC") : "";
    const m = LINK_QUERY.exec(before);
    const query = m?.[1] !== void 0 && m[1].length <= 80 ? m[1] : void 0;
    if (query === void 0) return closeComplete();
    C.from = s.from - query.length - 2;
    C.to = s.from;
    if (query === C.query && C.open) return;
    C.query = query;
    const seq = ++C.seq;
    void complete(query).catch(() => []).then((list) => {
      if (seq !== C.seq || editor.isDestroyed) return;
      const name = query.trim();
      const make = name && options.create && !name.includes("#") && !name.includes("|") ? !list.some((c) => c.label.toLowerCase() === name.toLowerCase()) : false;
      C.list = [
        ...list.slice(0, 50),
        ...make ? [{ label: `Create note \u2018${name}\u2019`, insert: "", create: name }] : []
      ];
      C.i = 0;
      if (!C.list.length) {
        $cmp.hidden = true;
        C.open = false;
        return;
      }
      C.open = true;
      paintComplete();
      pop($cmp, view.coordsAtPos(C.from), true);
    });
  }
  function paintComplete() {
    $cmp.innerHTML = C.list.map(
      (c, i) => `<button role="option" aria-selected="${i === C.i}" data-c="${i}" class="${i === C.i ? "on" : ""}"><span class="npg-oi">${c.create ? ICON.plus : ICON.file}</span><span class="npg-ot">${esc4(c.label)}</span></button>`
    ).join("");
    showOn($cmp);
  }
  function closeComplete() {
    C.seq++;
    C.query = null;
    if (!C.open) return;
    C.open = false;
    $cmp.hidden = true;
  }
  function pickComplete(i) {
    const c = C.list[i];
    if (!c) return;
    closeComplete();
    const raw = c.insert.startsWith("[[") ? c.insert : `[[${c.insert}]]`;
    const after = editor.state.doc.textBetween(
      C.to,
      Math.min(C.to + 2, editor.state.selection.$from.end()),
      "",
      ""
    );
    const to = after === "]]" ? C.to + 2 : C.to;
    if (c.create !== void 0) {
      void createAndLink(c.create, { from: C.from, to });
      return;
    }
    editor.chain().focus().insertContentAt({ from: C.from, to }, { type: "wikilink", attrs: { raw } }).run();
  }
  $cmp.addEventListener("mousedown", (e) => {
    const b = e.target.closest("[data-c]");
    if (!b) return;
    e.preventDefault();
    pickComplete(Number(b.dataset.c));
  });
  function showFix(pos, mark) {
    const found = issueAt(editor.state, pos);
    if (!found) return false;
    const { issue } = found;
    $fix.innerHTML = `<p>${esc4(issue.message)}</p>` + (editor.isEditable && issue.replacements.length ? `<div>${issue.replacements.slice(0, 6).map((r2, i) => `<button data-x="${i}">${esc4(r2 || "(remove)")}</button>`).join("")}</div>` : "") + (editor.isEditable ? '<div class="npg-fix-more"><button data-ignore>Ignore</button></div>' : "");
    const r = mark.getBoundingClientRect();
    pop($fix, { left: r.left, top: r.top, bottom: r.bottom }, true);
    $fix.onmousedown = (e) => {
      const ignore = e.target.closest("[data-ignore]");
      const b = e.target.closest("[data-x]");
      if (!b && !ignore) return;
      e.preventDefault();
      $fix.hidden = true;
      const now = issueAt(editor.state, pos);
      if (!now) return;
      if (ignore) {
        const cleared2 = clearIssue(editor.state, pos, true);
        if (cleared2) view.dispatch(cleared2);
        view.focus();
        options.onScribeFix?.(false);
        return;
      }
      const rep = b ? issue.replacements[Number(b.dataset.x)] : void 0;
      if (rep === void 0) return;
      const cleared = clearIssue(editor.state, pos);
      if (cleared) view.dispatch(cleared);
      view.dispatch(editor.state.tr.insertText(rep, now.from, now.to));
      view.focus();
      options.onScribeFix?.(true);
    };
    return true;
  }
  function keyDown(e) {
    if (C.open) {
      const n = C.list.length;
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        C.i = (C.i + (e.key === "ArrowDown" ? 1 : -1) + n) % n;
        paintComplete();
        return true;
      }
      if (e.key === "Enter" || e.key === "Tab") {
        pickComplete(C.i);
        return true;
      }
      if (e.key === "Escape") {
        closeComplete();
        return true;
      }
    }
    if (M.open) {
      const n = M.list.length;
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        M.i = (M.i + (e.key === "ArrowDown" ? 1 : -1) + n) % n;
        for (const [i, x] of [...$menu.querySelectorAll("[data-m]")].entries())
          x.classList.toggle("on", i === M.i);
        showOn($menu);
        return true;
      }
      if (e.key === "Enter" || e.key === "Tab") {
        pick(M.i);
        return true;
      }
      if (e.key === "Escape") {
        closeMenu();
        return true;
      }
    }
    if (!$fix.hidden && e.key === "Escape") {
      $fix.hidden = true;
      return true;
    }
    if (linkModifier(e) && !e.altKey && e.key.toLowerCase() === "k") {
      e.preventDefault();
      e.stopPropagation();
      linkBox();
      return true;
    }
    if (e.metaKey && e.shiftKey && e.code === "KeyS") {
      editor.chain().focus().toggleStrike().run();
      return true;
    }
    return false;
  }
  let hb = null;
  function blockAt(y) {
    const box = view.dom.getBoundingClientRect();
    const at = view.posAtCoords({ left: box.left + 30, top: y });
    if (!at) return null;
    const doc = editor.state.doc;
    const $p = doc.resolve(at.inside >= 0 ? at.inside : at.pos);
    const pos = $p.depth >= 2 && LISTS.includes($p.node(1).type.name) ? $p.before(2) : $p.depth ? $p.before(1) : at.inside >= 0 ? at.inside : null;
    if (pos == null) return null;
    if (doc.nodeAt(pos)?.type.name === "frontmatter") return null;
    const dom = view.nodeDOM(pos);
    return dom instanceof HTMLElement ? { pos, dom } : null;
  }
  el.addEventListener("mousemove", (e) => {
    const t = e.target;
    if (e.buttons || t.closest(".npg-pop") || t.closest(".npg-h") || !editor.isEditable) return;
    const b = blockAt(e.clientY);
    if (!b) return;
    hb = b;
    const r = b.dom.getBoundingClientRect();
    const host = el.getBoundingClientRect();
    const lh = parseFloat(getComputedStyle(b.dom).lineHeight) || 24;
    $h.hidden = false;
    $h.style.top = `${r.top - host.top + el.scrollTop + Math.max(0, (Math.min(lh, r.height) - 24) / 2)}px`;
    $h.style.left = `${r.left - host.left - 52}px`;
  });
  el.addEventListener("mouseleave", () => {
    $h.hidden = true;
  });
  const add = q(".npg-add");
  add.addEventListener("mousedown", (e) => e.preventDefault());
  add.addEventListener("click", (e) => {
    if (!hb) return;
    const node = editor.state.doc.nodeAt(hb.pos);
    if (!node) return;
    const above = e.altKey;
    const at = above ? hb.pos : hb.pos + node.nodeSize;
    if (!above && node.type.name === "paragraph" && !node.content.size)
      editor.chain().focus().setTextSelection(hb.pos + 1).insertContent("/").run();
    else
      editor.chain().focus().insertContentAt(at, { type: "paragraph" }).setTextSelection(at + 1).insertContent("/").run();
  });
  const grip = q(".npg-grip");
  grip.addEventListener("mousedown", (e) => e.stopPropagation());
  grip.addEventListener("click", () => {
    if (!hb) return;
    M.pos = hb.pos;
    editor.chain().focus().setNodeSelection(hb.pos).run();
    const r = grip.getBoundingClientRect();
    showMenu("block", "", { left: r.left, top: r.top, bottom: r.bottom });
  });
  grip.addEventListener("dragstart", (e) => {
    if (!hb || !e.dataTransfer) return;
    const sel = NodeSelection.create(editor.state.doc, hb.pos);
    view.dispatch(editor.state.tr.setSelection(sel));
    const slice = sel.content();
    const ser = view.serializeForClipboard?.(slice);
    e.dataTransfer.clearData();
    if (ser) {
      e.dataTransfer.setData("text/html", ser.dom.innerHTML);
      e.dataTransfer.setData("text/plain", ser.text);
    }
    e.dataTransfer.effectAllowed = "move";
    e.dataTransfer.setDragImage(hb.dom, 0, 0);
    view.dragging = {
      slice,
      move: true
    };
  });
  grip.addEventListener("dragend", () => {
    ;
    view.dragging = null;
  });
  function tableBar() {
    const $p = editor.state.selection.$from;
    let d = $p.depth;
    while (d > 0 && $p.node(d).type.name !== "table") d--;
    if (!d || !editor.isFocused || !editor.isEditable) {
      $tbl.hidden = true;
      return;
    }
    const dom = view.nodeDOM($p.before(d));
    const t = dom instanceof HTMLElement ? dom.matches("table") ? dom : dom.querySelector("table") : null;
    if (!t) {
      $tbl.hidden = true;
      return;
    }
    if ($tbl.hidden || !$tbl.children.length)
      $tbl.innerHTML = TABLE.map(
        ([l, cls], i) => `<button data-t="${i}" class="${cls}">${esc4(l)}</button>`
      ).join("");
    const r = t.getBoundingClientRect();
    const host = el.getBoundingClientRect();
    $tbl.hidden = false;
    $tbl.style.left = `${r.left - host.left}px`;
    $tbl.style.top = `${r.top - host.top + el.scrollTop - $tbl.offsetHeight - 6}px`;
  }
  $tbl.addEventListener("mousedown", (e) => {
    const b = e.target.closest("[data-t]");
    if (!b) return;
    e.preventDefault();
    const run2 = TABLE[Number(b.dataset.t)]?.[2];
    if (run2) run2(editor.chain().focus()).run();
    tableBar();
  });
  function pop(box, at, below) {
    box.hidden = false;
    const host = el.getBoundingClientRect();
    const w = box.offsetWidth;
    const h = box.offsetHeight;
    let top = (below ? at.bottom + 6 : at.top - h - 8) - host.top + el.scrollTop;
    const vv = window.visualViewport;
    const bottom = Math.min(host.bottom, window.innerHeight, vv ? vv.offsetTop + vv.height : Infinity);
    if (below && at.bottom + 6 + h > bottom && at.top - h - 8 > Math.max(host.top, 0))
      top = at.top - h - 8 - host.top + el.scrollTop;
    if (!below && top < el.scrollTop) top = at.bottom + 6 - host.top + el.scrollTop;
    box.style.top = `${top}px`;
    box.style.left = `${Math.max(8, Math.min(at.left - host.left, host.width - w - 12))}px`;
  }
  el.addEventListener("scroll", () => {
    $bub.hidden = true;
    closeMenu();
    closeComplete();
    $lnk.hidden = true;
    $fix.hidden = true;
    tableBar();
  });
  el.addEventListener("mousedown", (e) => {
    const t = e.target;
    if (!t.closest(".npg-lnk, .npg-menu")) $lnk.hidden = true;
    if (!t.closest(".npg-fix")) $fix.hidden = true;
    if (!t.closest(".npg-menu") && M.mode !== "slash") closeMenu();
    if ((t === el || t === $in) && editor.isEditable) {
      e.preventDefault();
      const last = editor.state.doc.lastChild;
      if (last && (last.type.name !== "paragraph" || last.content.size))
        editor.chain().insertContentAt(editor.state.doc.content.size, { type: "paragraph" }).run();
      editor.commands.focus("end");
    }
  });
  if (!load(options.text)) {
    editor.destroy();
    el.remove();
    options.onCannotHold(FALLBACK);
    return null;
  }
  quiet = false;
  function hidePopups() {
    $bub.hidden = true;
    closeMenu();
    closeComplete();
    $lnk.hidden = true;
    $tbl.hidden = true;
    $fix.hidden = true;
    $h.hidden = true;
  }
  const REWRITABLE = /* @__PURE__ */ new Set([
    "paragraph",
    "heading",
    "bulletList",
    "orderedList",
    "taskList",
    "blockquote"
  ]);
  const paragraph = () => {
    const focused = editor.isFocused || editor.view.dom.contains(document.activeElement);
    if (!focused || !codec || !serialize) return null;
    const { $from, $to, empty } = editor.state.selection;
    if ($from.depth < 1 || $to.depth < 1) return null;
    const from = $from.before(1);
    const to = $to.after(1);
    const nodes = [];
    editor.state.doc.nodesBetween(from, to, (node, pos) => {
      if (pos >= from && pos < to) nodes.push(node);
      return false;
    });
    if (!nodes.length || !nodes.every((n) => REWRITABLE.has(n.type.name))) return null;
    if (!nodes.some((n) => n.textContent.trim())) return null;
    const selected = !empty && !!editor.state.doc.textBetween($from.pos, $to.pos).trim();
    const end = editor.view.coordsAtPos(selected ? $to.pos : to - 1);
    const box = el.getBoundingClientRect();
    const bottom = Math.min(box.bottom, window.innerHeight);
    const inView = end.top >= Math.max(box.top, 0) && end.bottom <= bottom;
    return {
      text: nodes.map((n) => serialize(n).trim()).filter(Boolean).join("\n\n"),
      rect: inView ? new DOMRect(end.left, end.top, 1, end.bottom - end.top) : new DOMRect(box.right - 72, bottom - 32, 1, 20),
      selected,
      field: editor.view.dom.getBoundingClientRect(),
      replace: (next) => {
        const content = (codec.parse(next).content ?? []).filter(
          (n) => n.type !== "paragraph" || (n.content?.length ?? 0) > 0
        );
        if (!content.length) return;
        editor.chain().focus().insertContentAt({ from, to }, content).run();
      }
    };
  };
  let lastFormat = "";
  editor.on("transaction", () => {
    if (!quiet) reportFormat();
  });
  editor.on("focus", () => {
    if (!quiet) reportFormat();
  });
  function reportFormat() {
    if (!options.onFormat || editor.isDestroyed) return;
    const marks = ["bold", "italic", "strike", "code", "link"].filter(
      (m) => editor.isActive(m)
    );
    const block = editor.isActive("taskList") ? "todo" : editor.isActive("bulletList") ? "ul" : editor.isActive("orderedList") ? "ol" : editor.isActive("blockquote") ? "quote" : editor.isActive("codeBlock") ? "codeblock" : editor.isActive("heading", { level: 1 }) ? "h1" : editor.isActive("heading", { level: 2 }) ? "h2" : editor.isActive("heading", { level: 3 }) ? "h3" : editor.isActive("paragraph") ? "text" : "other";
    const format = {
      marks: [...marks],
      block,
      canUndo: editor.can().undo(),
      canRedo: editor.can().redo()
    };
    const key2 = JSON.stringify(format);
    if (key2 === lastFormat) return;
    lastFormat = key2;
    options.onFormat(format);
  }
  const BLOCK_KEY = { codeblock: "code" };
  function run(command) {
    const c = editor.chain().focus();
    switch (command) {
      case "bold":
        return void c.toggleBold().run();
      case "italic":
        return void c.toggleItalic().run();
      case "strike":
        return void c.toggleStrike().run();
      case "code":
        return void c.toggleCode().run();
      case "link":
        c.run();
        return linkBox();
      case "indent":
        return void (editor.can().sinkListItem("taskItem") ? c.sinkListItem("taskItem") : c.sinkListItem("listItem")).run();
      case "outdent":
        return void (editor.can().liftListItem("taskItem") ? c.liftListItem("taskItem") : c.liftListItem("listItem")).run();
      case "undo":
        return void c.undo().run();
      case "redo":
        return void c.redo().run();
    }
    const key2 = BLOCK_KEY[command] ?? command;
    const item = BLOCKS.find((b) => b.k === key2);
    if (!item?.run) return void c.run();
    const already = lastFormat && JSON.parse(lastFormat).block === command;
    if (already && command !== "text") return void BLOCKS.find((b) => b.k === "text").run(c).run();
    item.run(c).run();
  }
  function insert(markdown) {
    if (!codec || !markdown.trim()) return;
    const content = (codec.parse(markdown).content ?? []).filter(
      (n) => n.type !== "paragraph" || (n.content?.length ?? 0) > 0
    );
    if (content.length) editor.chain().focus().insertContent(content).run();
  }
  return {
    el,
    set,
    flush,
    paragraph,
    reveal,
    run,
    insert,
    focus: () => {
      editor.commands.focus();
    },
    get hidden() {
      return el.hidden;
    },
    set hidden(h) {
      el.hidden = h;
      if (h) hidePopups();
    },
    get editable() {
      return editor.isEditable;
    },
    set editable(v) {
      editor.setEditable(v, false);
      if (!v) hidePopups();
    },
    destroy: () => {
      flush();
      clearTimeout(changeT);
      clearTimeout(hoverT);
      editor.destroy();
      el.remove();
    }
  };
}
function showOn(box) {
  const on = box.querySelector(".on");
  if (!on) return;
  const top = on.getBoundingClientRect().top - box.getBoundingClientRect().top + box.scrollTop;
  if (top < box.scrollTop) box.scrollTop = top;
  else if (top + on.offsetHeight > box.scrollTop + box.clientHeight)
    box.scrollTop = top + on.offsetHeight - box.clientHeight;
}
export {
  createPageView
};
