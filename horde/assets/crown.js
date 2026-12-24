const __vite__mapDeps = (
  i,
  m = __vite__mapDeps,
  d = m.f ||
    (m.f = [
      "./browserAll-DzdDUXfg.js",
      "./CanvasPool-DMjA8GIF.js",
      "./init-DFsiOxk2.js",
      "./canvasUtils-8WAulICR.js",
      "./init-DHRYxUnu.js",
      "./webworkerAll-BcN-ZlMt.js",
      "./WebGPURenderer-6jDNSzoH.js",
      "./WebGPURenderer-V3h9r9j-.js",
      "./getTextureBatchBindGroup-CB_rmm0A.js",
      "./RenderTargetSystem-kJHYnEpK.js",
      "./getTexelRangeRects-BiSo0WjI.js",
      "./WebGLRenderer-DMRNwzWZ.js",
      "./WebGLRenderer-C59yTKK1.js",
      "./CanvasRenderer-BS3KNbA2.js",
      "./CanvasRenderer-DuR4r56R.js",
    ]),
) => i.map((i) => d[i]);
import {
  At as e,
  B as t,
  C as n,
  D as r,
  Dt as i,
  E as a,
  Et as o,
  F as s,
  G as c,
  Gt as l,
  H as u,
  I as d,
  J as f,
  K as p,
  L as m,
  Lt as h,
  O as g,
  Ot as _,
  P as v,
  Rt as y,
  S as ee,
  T as te,
  Tt as b,
  U as x,
  Ut as ne,
  V as re,
  W as ie,
  Wt as ae,
  Xt as oe,
  Y as se,
  Zt as ce,
  a as le,
  an as ue,
  at as de,
  c as fe,
  cn as S,
  ct as pe,
  en as me,
  f as he,
  h as ge,
  i as _e,
  it as ve,
  k as C,
  kt as ye,
  ln as be,
  lt as xe,
  m as Se,
  o as Ce,
  on as w,
  p as we,
  q as Te,
  r as T,
  s as E,
  sn as D,
  tn as Ee,
  un as O,
  w as k,
} from "./CanvasPool-DMjA8GIF.js";
import { n as De, r as Oe, t as ke } from "./init-DFsiOxk2.js";
import {
  B as Ae,
  J as je,
  K as Me,
  V as Ne,
  X as Pe,
  Y as Fe,
  Z as A,
  b as j,
  q as Ie,
  v as Le,
  x as Re,
  y as M,
} from "./RenderTargetSystem-kJHYnEpK.js";
import { i as N, r as ze } from "./CanvasRenderer-DuR4r56R.js";
import { n as Be, t as Ve } from "./canvasUtils-8WAulICR.js";
(function () {
  let e = document.createElement(`link`).relList;
  if (e && e.supports && e.supports(`modulepreload`)) return;
  for (let e of document.querySelectorAll(`link[rel="modulepreload"]`)) n(e);
  new MutationObserver((e) => {
    for (let t of e)
      if (t.type === `childList`)
        for (let e of t.addedNodes)
          e.tagName === `LINK` && e.rel === `modulepreload` && n(e);
  }).observe(document, { childList: !0, subtree: !0 });
  function t(e) {
    let t = {};
    return (
      e.integrity && (t.integrity = e.integrity),
      e.referrerPolicy && (t.referrerPolicy = e.referrerPolicy),
      (t.credentials =
        e.crossOrigin === `use-credentials`
          ? `include`
          : e.crossOrigin === `anonymous`
            ? `omit`
            : `same-origin`),
      t
    );
  }
  function n(e) {
    if (e.ep) return;
    e.ep = !0;
    let n = t(e);
    fetch(e.href, n);
  }
})();
var P,
  He,
  Ue,
  We,
  Ge,
  F,
  Ke = O(() => {
    ((P = `modulepreload`),
      (He = function (e, t) {
        return new URL(e, t).href;
      }),
      (Ue = {}),
      (We = function (e) {
        return e.pathname.endsWith(`.css`);
      }),
      (Ge = function (e, t, n) {
        if (t in e) return e[t];
        let r = n();
        if (!r) {
          e[t] = void 0;
          return;
        }
        let i = r.then(
          () => {
            e[t] = void 0;
          },
          (n) => {
            throw ((e[t] = void 0), n);
          },
        );
        return ((e[t] = i), i);
      }),
      (F = function (e, t, n) {
        let r = Promise.resolve();
        if (t && t.length > 0) {
          let e,
            i = document.querySelector(`meta[property=csp-nonce]`),
            a = i?.nonce || i?.getAttribute(`nonce`);
          function o(e) {
            return Promise.all(
              e.map((e) =>
                Promise.resolve(e).then(
                  (e) => ({ status: `fulfilled`, value: e }),
                  (e) => ({ status: `rejected`, reason: e }),
                ),
              ),
            );
          }
          function s(e) {
            return import.meta.resolve
              ? new URL(import.meta.resolve(e))
              : new URL(e, import.meta.url);
          }
          r = o(
            t
              .map((t) => {
                t = He(t, n);
                let r = s(t),
                  i = We(r);
                return Ge(Ue, r.href, () => {
                  if (e === void 0) {
                    e = { all: new Set(), styles: new Set() };
                    let t = document.getElementsByTagName(`link`);
                    for (let n = t.length - 1; n >= 0; n--) {
                      let r = t[n];
                      (e.all.add(r.href),
                        r.rel === `stylesheet` && e.styles.add(r.href));
                    }
                  }
                  if ((i ? e.styles : e.all).has(r.href)) return;
                  let t = document.createElement(`link`);
                  if (
                    ((t.rel = i ? `stylesheet` : P),
                    i || (t.as = `script`),
                    (t.crossOrigin = ``),
                    (t.href = r.href),
                    a && t.setAttribute(`nonce`, a),
                    document.head.appendChild(t),
                    i)
                  )
                    return new Promise((e, n) => {
                      (t.addEventListener(`load`, e),
                        t.addEventListener(`error`, () =>
                          n(Error(`Unable to preload CSS for ${r}`)),
                        ));
                    });
                });
              })
              .filter((e) => e !== void 0),
          );
        }
        function i(e) {
          let t = new Event(`vite:preloadError`, { cancelable: !0 });
          if (((t.payload = e), window.dispatchEvent(t), !t.defaultPrevented))
            throw e;
        }
        return r.then((t) => {
          for (let e of t || []) e.status === `rejected` && i(e.reason);
          return e().catch(i);
        });
      }));
  }),
  qe,
  Je = O(() => {
    (S(),
      Ke(),
      (qe = {
        extension: { type: w.Environment, name: `browser`, priority: -1 },
        test: () => !0,
        load: async () => {
          await F(
            () => import(`./browserAll-DzdDUXfg.js`),
            __vite__mapDeps([0, 1, 2, 3, 4]),
            import.meta.url,
          );
        },
      }));
  }),
  Ye,
  Xe = O(() => {
    (S(),
      Ke(),
      (Ye = {
        extension: { type: w.Environment, name: `webworker`, priority: 0 },
        test: () => typeof self < `u` && self.WorkerGlobalScope !== void 0,
        load: async () => {
          await F(
            () => import(`./webworkerAll-BcN-ZlMt.js`),
            __vite__mapDeps([5, 1, 2, 3, 4]),
            import.meta.url,
          );
        },
      }));
  });
function Ze(e) {
  return (
    Qe === void 0 &&
      (Qe = (() => {
        let n = {
          stencil: !0,
          failIfMajorPerformanceCaveat:
            e ?? Pe.defaultOptions.failIfMajorPerformanceCaveat,
        };
        try {
          if (!t.get().getWebGLRenderingContext()) return !1;
          let e = t.get().createCanvas().getContext(`webgl`, n),
            r = !!e?.getContextAttributes()?.stencil;
          if (e) {
            let t = e.getExtension(`WEBGL_lose_context`);
            t && t.loseContext();
          }
          return ((e = null), r);
        } catch {
          return !1;
        }
      })()),
    Qe
  );
}
var Qe,
  $e = O(() => {
    (re(), A());
  });
async function et(e = {}) {
  return (
    tt === void 0 &&
      (tt = await (async () => {
        let n = t.get().getNavigator().gpu;
        if (!n) return !1;
        try {
          return (await (await n.requestAdapter(e)).requestDevice(), !0);
        } catch {
          return !1;
        }
      })()),
    tt
  );
}
var tt,
  nt = O(() => {
    re();
  });
async function rt(e) {
  let t = [];
  e.preference
    ? Array.isArray(e.preference)
      ? (t = e.preference.slice())
      : (t.push(e.preference),
        it.forEach((n) => {
          n !== e.preference && t.push(n);
        }))
    : (t = it.slice());
  let n,
    r = {};
  for (let i = 0; i < t.length; i++) {
    let a = t[i];
    if (a === `webgpu` && (await et())) {
      let { WebGPURenderer: t } = await F(
        async () => {
          let { WebGPURenderer: e } = await import(
            `./WebGPURenderer-6jDNSzoH.js`
          );
          return { WebGPURenderer: e };
        },
        __vite__mapDeps([6, 7, 1, 8, 9, 10]),
        import.meta.url,
      );
      ((n = t), (r = { ...e, ...e.webgpu }));
      break;
    }
    if (
      a === `webgl` &&
      Ze(
        e.failIfMajorPerformanceCaveat ??
          Pe.defaultOptions.failIfMajorPerformanceCaveat,
      )
    ) {
      let { WebGLRenderer: t } = await F(
        async () => {
          let { WebGLRenderer: e } = await import(
            `./WebGLRenderer-DMRNwzWZ.js`
          );
          return { WebGLRenderer: e };
        },
        __vite__mapDeps([11, 12, 1, 9, 10]),
        import.meta.url,
      );
      ((n = t), (r = { ...e, ...e.webgl }));
      break;
    }
    if (a === `canvas`) {
      let { CanvasRenderer: t } = await F(
        async () => {
          let { CanvasRenderer: e } = await import(
            `./CanvasRenderer-BS3KNbA2.js`
          );
          return { CanvasRenderer: e };
        },
        __vite__mapDeps([13, 14, 1, 9, 3, 8]),
        import.meta.url,
      );
      ((n = t), (r = { ...e, ...e.canvasOptions }));
      break;
    }
  }
  if ((delete r.webgpu, delete r.webgl, delete r.canvasOptions, !n))
    throw Error(`No available renderer for the current environment`);
  let i = new n();
  return (await i.init(r), i);
}
var it,
  at = O(() => {
    ($e(), nt(), A(), Ke(), (it = [`webgl`, `webgpu`, `canvas`]));
  }),
  ot,
  st = O(() => {
    (S(),
      (ot = class {
        static init(e) {
          (Object.defineProperty(this, "resizeTo", {
            configurable: !0,
            set(e) {
              (globalThis.removeEventListener(`resize`, this.queueResize),
                (this._resizeTo = e),
                e &&
                  (globalThis.addEventListener(`resize`, this.queueResize),
                  this.resize()));
            },
            get() {
              return this._resizeTo;
            },
          }),
            (this.queueResize = () => {
              this._resizeTo &&
                (this._cancelResize(),
                (this._resizeId = requestAnimationFrame(() => this.resize())));
            }),
            (this._cancelResize = () => {
              this._resizeId &&= (cancelAnimationFrame(this._resizeId), null);
            }),
            (this.resize = () => {
              if (!this._resizeTo) return;
              this._cancelResize();
              let e, t;
              if (this._resizeTo === globalThis.window)
                ((e = globalThis.innerWidth), (t = globalThis.innerHeight));
              else {
                let { clientWidth: n, clientHeight: r } = this._resizeTo;
                ((e = n), (t = r));
              }
              (this.renderer.resize(e, t), this.render());
            }),
            (this._resizeId = null),
            (this._resizeTo = null),
            (this.resizeTo = e.resizeTo || null));
        }
        static destroy() {
          (globalThis.removeEventListener(`resize`, this.queueResize),
            this._cancelResize(),
            (this._cancelResize = null),
            (this.queueResize = null),
            (this.resizeTo = null),
            (this.resize = null));
        }
      }),
      (ot.extension = w.Application));
  }),
  ct,
  lt = O(() => {
    (S(),
      m(),
      s(),
      (ct = class {
        static init(e) {
          ((e = Object.assign({ autoStart: !0, sharedTicker: !1 }, e)),
            Object.defineProperty(this, "ticker", {
              configurable: !0,
              set(e) {
                (this._ticker && this._ticker.remove(this.render, this),
                  (this._ticker = e),
                  e && e.add(this.render, this, d.LOW));
              },
              get() {
                return this._ticker;
              },
            }),
            (this.stop = () => {
              this._ticker.stop();
            }),
            (this.start = () => {
              this._ticker.start();
            }),
            (this._ticker = null),
            (this.ticker = e.sharedTicker ? v.shared : new v()),
            e.autoStart && this.start());
        }
        static destroy() {
          if (this._ticker) {
            let e = this._ticker;
            ((this.ticker = null), e.destroy());
          }
        }
      }),
      (ct.extension = w.Application));
  }),
  ut = O(() => {
    (S(), st(), lt(), D.add(ot), D.add(ct));
  }),
  I,
  dt,
  L = O(() => {
    (S(),
      at(),
      Te(),
      Fe(),
      ae(),
      ut(),
      (I = class e {
        constructor(...e) {
          ((this.stage = new p()),
            e[0] !== void 0 &&
              ne(
                l,
                `Application constructor options are deprecated, please use Application.init() instead.`,
              ));
        }
        async init(t) {
          ((t = { ...t }),
            (this.stage ||= new p()),
            (this.renderer = await rt(t)),
            e._plugins.forEach((e) => {
              e.init.call(this, t);
            }));
        }
        render() {
          this.renderer.render({ container: this.stage });
        }
        get canvas() {
          return this.renderer.canvas;
        }
        get view() {
          return (
            ne(
              l,
              `Application.view is deprecated, please use Application.canvas instead.`,
            ),
            this.renderer.canvas
          );
        }
        get screen() {
          return this.renderer.screen;
        }
        get domContainerRoot() {
          return this.renderer.renderPipes.dom?._domElement;
        }
        destroy(t = !1, n = !1) {
          let r = e._plugins.slice(0);
          (r.reverse(),
            r.forEach((e) => {
              e.destroy.call(this);
            }),
            this.stage.destroy(n),
            (this.stage = null),
            this.renderer.destroy(t),
            (this.renderer = null));
        }
      }),
      (I._plugins = []),
      (dt = I),
      D.handleByList(w.Application, dt._plugins),
      D.add(je));
  }),
  ft,
  pt = O(() => {
    (Be(),
      (ft = class {
        execute(e, t) {
          let n = e.renderer,
            r = n.canvasContext.activeContext,
            i = t.particleChildren,
            a = t.texture;
          (r.save(),
            n.canvasContext.setContextTransform(
              t.worldTransform,
              t.roundPixels,
            ),
            n.canvasContext.setBlendMode(t.groupBlendMode));
          let o = t.groupColorAlpha,
            s = n.filter?.alphaMultiplier ?? 1,
            c = (((o >>> 24) & 255) / 255) * s;
          for (let e = 0; e < i.length; e++) {
            let t = i[e],
              n = t.texture || a;
            if (!n?.source?.resource) continue;
            let o = t.color,
              s = (((o >>> 24) & 255) / 255) * c;
            if (s <= 0) continue;
            let l = o & 16777215,
              u = ((l & 255) << 16) + (l & 65280) + ((l >> 16) & 255),
              d = n.source.resource;
            u !== 16777215 && (d = Ve.getTintedCanvas({ texture: n }, u));
            let f = n.frame,
              p = n.source.resolution,
              m = f.x * p,
              h = f.y * p,
              g = f.width * p,
              _ = f.height * p;
            r.globalAlpha = s;
            let v = -t.anchorX * f.width,
              y = -t.anchorY * f.height;
            t.rotation !== 0 || t.scaleX !== 1 || t.scaleY !== 1
              ? (r.save(),
                r.translate(t.x, t.y),
                r.rotate(t.rotation),
                r.scale(t.scaleX, t.scaleY),
                r.drawImage(d, m, h, g, _, v, y, f.width, f.height),
                r.restore())
              : r.drawImage(d, m, h, g, _, t.x + v, t.y + y, f.width, f.height);
          }
          r.restore();
        }
      }));
  });
function R(e, t = null) {
  let n = e * 6;
  if (
    ((t ||= n > 65535 ? new Uint32Array(n) : new Uint16Array(n)),
    t.length !== n)
  )
    throw Error(
      `Out buffer length is incorrect, got ${t.length} and expected ${n}`,
    );
  for (let e = 0, r = 0; e < n; e += 6, r += 4)
    ((t[e + 0] = r + 0),
      (t[e + 1] = r + 1),
      (t[e + 2] = r + 2),
      (t[e + 3] = r + 0),
      (t[e + 4] = r + 2),
      (t[e + 5] = r + 3));
  return t;
}
var mt = O(() => {});
function ht(e) {
  return { dynamicUpdate: gt(e, !0), staticUpdate: gt(e, !1) };
}
function gt(e, t) {
  let n = [];
  n.push(`

        var index = 0;

        for (let i = 0; i < ps.length; ++i)
        {
            const p = ps[i];

            `);
  let r = 0;
  for (let i in e) {
    let o = e[i];
    if (t !== o.dynamic) continue;
    (n.push(`offset = index + ${r}`), n.push(o.code));
    let s = a(o.format);
    r += s.stride / 4;
  }
  (n.push(`
            index += stride * 4;
        }
    `),
    n.unshift(`
        var stride = ${r};
    `));
  let i = n.join(`
`);
  return Function(`ps`, `f32v`, `u32v`, i);
}
var _t = O(() => {
  r();
});
function vt(e) {
  let t = [];
  for (let n in e) {
    let r = e[n];
    t.push(n, r.code, r.dynamic ? `d` : `s`);
  }
  return t.join(`_`);
}
var yt,
  bt = O(() => {
    (Ce(),
      fe(),
      _e(),
      r(),
      Ie(),
      mt(),
      _t(),
      (yt = class {
        constructor(e) {
          ((this._size = 0), (this._generateParticleUpdateCache = {}));
          let t = (this._size = e.size ?? 1e3),
            n = e.properties,
            r = 0,
            i = 0;
          for (let e in n) {
            let t = n[e],
              o = a(t.format);
            t.dynamic ? (i += o.stride) : (r += o.stride);
          }
          ((this._dynamicStride = i / 4),
            (this._staticStride = r / 4),
            (this.staticAttributeBuffer = new Me(t * 4 * r)),
            (this.dynamicAttributeBuffer = new Me(t * 4 * i)),
            (this.indexBuffer = R(t)));
          let o = new T(),
            s = 0,
            c = 0;
          ((this._staticBuffer = new le({
            data: new Float32Array(1),
            label: `static-particle-buffer`,
            shrinkToFit: !1,
            usage: E.VERTEX | E.COPY_DST,
          })),
            (this._dynamicBuffer = new le({
              data: new Float32Array(1),
              label: `dynamic-particle-buffer`,
              shrinkToFit: !1,
              usage: E.VERTEX | E.COPY_DST,
            })));
          for (let e in n) {
            let t = n[e],
              r = a(t.format);
            t.dynamic
              ? (o.addAttribute(t.attributeName, {
                  buffer: this._dynamicBuffer,
                  stride: this._dynamicStride * 4,
                  offset: s * 4,
                  format: t.format,
                }),
                (s += r.size))
              : (o.addAttribute(t.attributeName, {
                  buffer: this._staticBuffer,
                  stride: this._staticStride * 4,
                  offset: c * 4,
                  format: t.format,
                }),
                (c += r.size));
          }
          o.addIndex(this.indexBuffer);
          let l = this.getParticleUpdate(n);
          ((this._dynamicUpload = l.dynamicUpdate),
            (this._staticUpload = l.staticUpdate),
            (this.geometry = o));
        }
        getParticleUpdate(e) {
          let t = vt(e);
          return (
            this._generateParticleUpdateCache[t] ||
              (this._generateParticleUpdateCache[t] =
                this.generateParticleUpdate(e)),
            this._generateParticleUpdateCache[t]
          );
        }
        generateParticleUpdate(e) {
          return ht(e);
        }
        update(e, t) {
          e.length > this._size &&
            ((t = !0),
            (this._size = Math.max(e.length, (this._size * 1.5) | 0)),
            (this.staticAttributeBuffer = new Me(
              this._size * this._staticStride * 4 * 4,
            )),
            (this.dynamicAttributeBuffer = new Me(
              this._size * this._dynamicStride * 4 * 4,
            )),
            (this.indexBuffer = R(this._size)),
            this.geometry.indexBuffer.setDataWithSize(
              this.indexBuffer,
              this.indexBuffer.byteLength,
              !0,
            ));
          let n = this.dynamicAttributeBuffer;
          if (
            (this._dynamicUpload(e, n.float32View, n.uint32View),
            this._dynamicBuffer.setDataWithSize(
              this.dynamicAttributeBuffer.float32View,
              e.length * this._dynamicStride * 4,
              !0,
            ),
            t)
          ) {
            let t = this.staticAttributeBuffer;
            (this._staticUpload(e, t.float32View, t.uint32View),
              this._staticBuffer.setDataWithSize(
                t.float32View,
                e.length * this._staticStride * 4,
                !0,
              ));
          }
        }
        destroy() {
          (this._staticBuffer.destroy(),
            this._dynamicBuffer.destroy(),
            this.geometry.destroy());
        }
      }));
  }),
  xt,
  St = O(() => {
    xt = `varying vec2 vUV;
varying vec4 vColor;

uniform sampler2D uTexture;

void main(void){
    vec4 color = texture2D(uTexture, vUV) * vColor;
    gl_FragColor = color;
}`;
  }),
  Ct,
  z = O(() => {
    Ct = `attribute vec2 aVertex;
attribute vec2 aUV;
attribute vec4 aColor;

attribute vec2 aPosition;
attribute float aRotation;

uniform mat3 uTranslationMatrix;
uniform float uRound;
uniform vec2 uResolution;
uniform vec4 uColor;

varying vec2 vUV;
varying vec4 vColor;

vec2 roundPixels(vec2 position, vec2 targetSize)
{
    return (floor(((position * 0.5 + 0.5) * targetSize) + 0.5) / targetSize) * 2.0 - 1.0;
}

void main(void){
    float cosRotation = cos(aRotation);
    float sinRotation = sin(aRotation);
    float x = aVertex.x * cosRotation - aVertex.y * sinRotation;
    float y = aVertex.x * sinRotation + aVertex.y * cosRotation;

    vec2 v = vec2(x, y);
    v = v + aPosition;

    gl_Position = vec4((uTranslationMatrix * vec3(v, 1.0)).xy, 0.0, 1.0);

    if(uRound == 1.0)
    {
        gl_Position.xy = roundPixels(gl_Position.xy, uResolution);
    }

    vUV = aUV;
    vColor = vec4(aColor.rgb * aColor.a, aColor.a) * uColor;
}
`;
  }),
  B,
  V = O(() => {
    B = `
struct ParticleUniforms {
  uTranslationMatrix:mat3x3<f32>,
  uColor:vec4<f32>,
  uRound:f32,
  uResolution:vec2<f32>,
};

fn roundPixels(position: vec2<f32>, targetSize: vec2<f32>) -> vec2<f32>
{
  return (floor(((position * 0.5 + 0.5) * targetSize) + 0.5) / targetSize) * 2.0 - 1.0;
}

@group(0) @binding(0) var<uniform> uniforms: ParticleUniforms;

@group(1) @binding(0) var uTexture: texture_2d<f32>;
@group(1) @binding(1) var uSampler : sampler;

struct VSOutput {
    @builtin(position) position: vec4<f32>,
    @location(0) uv : vec2<f32>,
    @location(1) color : vec4<f32>,
  };
@vertex
fn mainVertex(
  @location(0) aVertex: vec2<f32>,
  @location(1) aPosition: vec2<f32>,
  @location(2) aUV: vec2<f32>,
  @location(3) aColor: vec4<f32>,
  @location(4) aRotation: f32,
) -> VSOutput {

   let v = vec2(
       aVertex.x * cos(aRotation) - aVertex.y * sin(aRotation),
       aVertex.x * sin(aRotation) + aVertex.y * cos(aRotation)
   ) + aPosition;

   var position = vec4((uniforms.uTranslationMatrix * vec3(v, 1.0)).xy, 0.0, 1.0);

   if(uniforms.uRound == 1.0) {
       position = vec4(roundPixels(position.xy, uniforms.uResolution), position.zw);
   }

    let vColor = vec4(aColor.rgb * aColor.a, aColor.a) * uniforms.uColor;

  return VSOutput(
   position,
   aUV,
   vColor,
  );
}

@fragment
fn mainFragment(
  @location(0) uv: vec2<f32>,
  @location(1) color: vec4<f32>,
  @builtin(position) position: vec4<f32>,
) -> @location(0) vec4<f32> {

    var sample = textureSample(uTexture, uSampler, uv) * color;

    return sample;
}`;
  }),
  H,
  U = O(() => {
    (o(),
      Ee(),
      C(),
      te(),
      ge(),
      e(),
      y(),
      St(),
      z(),
      V(),
      (H = class extends Se {
        constructor() {
          let e = g.from({ vertex: Ct, fragment: xt }),
            t = k.from({
              fragment: { source: B, entryPoint: `mainFragment` },
              vertex: { source: B, entryPoint: `mainVertex` },
            });
          super({
            glProgram: e,
            gpuProgram: t,
            resources: {
              uTexture: ye.WHITE.source,
              uSampler: new h({}),
              uniforms: {
                uTranslationMatrix: { value: new me(), type: `mat3x3<f32>` },
                uColor: { value: new b(16777215), type: `vec4<f32>` },
                uRound: { value: 1, type: `f32` },
                uResolution: { value: [0, 0], type: `vec2<f32>` },
              },
            },
          });
        }
      }));
  }),
  W,
  G = O(() => {
    (S(),
      Ee(),
      n(),
      Ne(),
      we(),
      Re(),
      pe(),
      M(),
      bt(),
      U(),
      (W = class {
        constructor(e, t) {
          ((this.state = he.for2d()),
            (this.localUniforms = new ee({
              uTranslationMatrix: { value: new me(), type: `mat3x3<f32>` },
              uColor: { value: new Float32Array(4), type: `vec4<f32>` },
              uRound: { value: 1, type: `f32` },
              uResolution: { value: [0, 0], type: `vec2<f32>` },
            })),
            (this.renderer = e),
            (this.adaptor = t),
            (this.defaultShader = new H()),
            (this.state = he.for2d()),
            (this._managedContainers = new j({
              renderer: e,
              type: `renderable`,
              name: `particleContainer`,
            })));
        }
        validateRenderable(e) {
          return !1;
        }
        addRenderable(e, t) {
          (this.renderer.renderPipes.batch.break(t), t.add(e));
        }
        getBuffers(e) {
          return e._gpuData[this.renderer.uid] || this._initBuffer(e);
        }
        _initBuffer(e) {
          return (
            (e._gpuData[this.renderer.uid] = new yt({
              size: e.particleChildren.length,
              properties: e._properties,
            })),
            this._managedContainers.add(e),
            e._gpuData[this.renderer.uid]
          );
        }
        updateRenderable(e) {}
        execute(e) {
          let t = e.particleChildren;
          if (t.length === 0) return;
          let n = this.renderer,
            r = this.getBuffers(e);
          e.texture ||= t[0].texture;
          let i = this.state;
          (r.update(t, e._childrenDirty),
            (e._childrenDirty = !1),
            (i.blendMode = Ae(e.groupBlendMode, e.texture._source)));
          let a = this.localUniforms.uniforms,
            o = a.uTranslationMatrix;
          e.worldTransform.copyTo(o);
          let s = n.globalUniforms.globalUniformData;
          ((o.tx -= s.offset.x),
            (o.ty -= s.offset.y),
            o.prepend(s.projectionMatrix),
            (a.uResolution = s.resolution),
            (a.uRound = n._roundPixels | e._roundPixels));
          let c = e.groupColorAlpha,
            l = s.worldColor,
            u = (((c >>> 24) * (l >>> 24)) / 255) | 0,
            d = xe(c & 16777215, l & 16777215);
          (Le(((u << 24) | d) >>> 0, a.uColor, 0),
            this.adaptor.execute(this, e));
        }
        destroy() {
          (this._managedContainers.destroy(),
            (this.renderer = null),
            (this.defaultShader &&= (this.defaultShader.destroy(), null)));
        }
      }),
      (W.extension = { type: [w.CanvasPipes], name: `particle` }));
  }),
  wt,
  Tt = O(() => {
    (S(),
      G(),
      pt(),
      (wt = class extends W {
        constructor(e) {
          super(e, new ft());
        }
      }),
      (wt.extension = { type: [w.CanvasPipes], name: `particle` }));
  }),
  Et,
  K = O(() => {
    Et = class {
      execute(e, t) {
        let n = e.state,
          r = e.renderer,
          i = t.shader || e.defaultShader;
        ((i.resources.uTexture = t.texture._source),
          (i.resources.uniforms = e.localUniforms));
        let a = r.gl,
          o = e.getBuffers(t);
        (r.shader.bind(i),
          r.state.set(n),
          r.geometry.bind(o.geometry, i.glProgram));
        let s =
          o.geometry.indexBuffer.data.BYTES_PER_ELEMENT === 2
            ? a.UNSIGNED_SHORT
            : a.UNSIGNED_INT;
        a.drawElements(a.TRIANGLES, t.particleChildren.length * 6, s, 0);
      }
    };
  }),
  Dt,
  Ot = O(() => {
    (S(),
      K(),
      G(),
      (Dt = class extends W {
        constructor(e) {
          super(e, new Et());
        }
      }),
      (Dt.extension = { type: [w.WebGLPipes], name: `particle` }));
  }),
  kt,
  At = O(() => {
    kt = class {
      execute(e, t) {
        let n = e.renderer,
          r = t.shader || e.defaultShader;
        ((r.groups[0] = n.renderPipes.uniformBatch.getUniformBindGroup(
          e.localUniforms,
          !0,
        )),
          (r.groups[1] = n.texture.getTextureBindGroup(t.texture)));
        let i = e.state,
          a = e.getBuffers(t);
        n.encoder.draw({
          geometry: a.geometry,
          shader: t.shader || e.defaultShader,
          state: i,
          size: t.particleChildren.length * 6,
        });
      }
    };
  }),
  jt,
  Mt = O(() => {
    (S(),
      At(),
      G(),
      (jt = class extends W {
        constructor(e) {
          super(e, new kt());
        }
      }),
      (jt.extension = { type: [w.WebGPUPipes], name: `particle` }));
  }),
  Nt,
  Pt,
  Ft = O(() => {
    (o(),
      e(),
      de(),
      se(),
      (Nt = class e {
        constructor(t) {
          if (t instanceof ye)
            ((this.texture = t), f(this, e.defaultOptions, {}));
          else {
            let n = { ...e.defaultOptions, ...t };
            f(this, n, {});
          }
        }
        get alpha() {
          return this._alpha;
        }
        set alpha(e) {
          ((this._alpha = Math.min(Math.max(e, 0), 1)), this._updateColor());
        }
        get tint() {
          return ve(this._tint);
        }
        set tint(e) {
          ((this._tint = b.shared.setValue(e ?? 16777215).toBgrNumber()),
            this._updateColor());
        }
        _updateColor() {
          this.color = this._tint + (((this._alpha * 255) | 0) << 24);
        }
      }),
      (Nt.defaultOptions = {
        anchorX: 0,
        anchorY: 0,
        x: 0,
        y: 0,
        scaleX: 1,
        scaleY: 1,
        rotation: 0,
        tint: 16777215,
        alpha: 1,
      }),
      (Pt = Nt));
  }),
  It,
  Lt = O(() => {
    It = {
      vertex: {
        attributeName: `aVertex`,
        format: `float32x2`,
        code: `
            const texture = p.texture;
            const sx = p.scaleX;
            const sy = p.scaleY;
            const ax = p.anchorX;
            const ay = p.anchorY;
            const trim = texture.trim;
            const orig = texture.orig;

            if (trim)
            {
                w1 = trim.x - (ax * orig.width);
                w0 = w1 + trim.width;

                h1 = trim.y - (ay * orig.height);
                h0 = h1 + trim.height;
            }
            else
            {
                w1 = -ax * (orig.width);
                w0 = w1 + orig.width;

                h1 = -ay * (orig.height);
                h0 = h1 + orig.height;
            }

            f32v[offset] = w1 * sx;
            f32v[offset + 1] = h1 * sy;

            f32v[offset + stride] = w0 * sx;
            f32v[offset + stride + 1] = h1 * sy;

            f32v[offset + (stride * 2)] = w0 * sx;
            f32v[offset + (stride * 2) + 1] = h0 * sy;

            f32v[offset + (stride * 3)] = w1 * sx;
            f32v[offset + (stride * 3) + 1] = h0 * sy;
        `,
        dynamic: !1,
      },
      position: {
        attributeName: `aPosition`,
        format: `float32x2`,
        code: `
            var x = p.x;
            var y = p.y;

            f32v[offset] = x;
            f32v[offset + 1] = y;

            f32v[offset + stride] = x;
            f32v[offset + stride + 1] = y;

            f32v[offset + (stride * 2)] = x;
            f32v[offset + (stride * 2) + 1] = y;

            f32v[offset + (stride * 3)] = x;
            f32v[offset + (stride * 3) + 1] = y;
        `,
        dynamic: !0,
      },
      rotation: {
        attributeName: `aRotation`,
        format: `float32`,
        code: `
            var rotation = p.rotation;

            f32v[offset] = rotation;
            f32v[offset + stride] = rotation;
            f32v[offset + (stride * 2)] = rotation;
            f32v[offset + (stride * 3)] = rotation;
        `,
        dynamic: !1,
      },
      uvs: {
        attributeName: `aUV`,
        format: `float32x2`,
        code: `
            var uvs = p.texture.uvs;

            f32v[offset] = uvs.x0;
            f32v[offset + 1] = uvs.y0;

            f32v[offset + stride] = uvs.x1;
            f32v[offset + stride + 1] = uvs.y1;

            f32v[offset + (stride * 2)] = uvs.x2;
            f32v[offset + (stride * 2) + 1] = uvs.y2;

            f32v[offset + (stride * 3)] = uvs.x3;
            f32v[offset + (stride * 3) + 1] = uvs.y3;
        `,
        dynamic: !1,
      },
      color: {
        attributeName: `aColor`,
        format: `unorm8x4`,
        code: `
            const c = p.color;

            u32v[offset] = c;
            u32v[offset + stride] = c;
            u32v[offset + (stride * 2)] = c;
            u32v[offset + (stride * 3)] = c;
        `,
        dynamic: !1,
      },
    };
  }),
  Rt = O(() => {
    (S(), Tt(), Ot(), Mt(), D.add(Dt), D.add(jt), D.add(wt));
  }),
  zt,
  Bt,
  Vt,
  Ht = O(() => {
    (_(),
      c(),
      Lt(),
      Rt(),
      (zt = new i(0, 0, 0, 0)),
      (Bt = class e extends ie {
        constructor(t = {}) {
          t = {
            ...e.defaultOptions,
            ...t,
            dynamicProperties: {
              ...e.defaultOptions.dynamicProperties,
              ...t?.dynamicProperties,
            },
          };
          let {
            dynamicProperties: n,
            shader: r,
            roundPixels: i,
            texture: a,
            particles: o,
            ...s
          } = t;
          (super({ label: `ParticleContainer`, ...s }),
            (this.renderPipeId = `particle`),
            (this.batched = !1),
            (this._childrenDirty = !1),
            (this.texture = a || null),
            (this.shader = r),
            (this._properties = {}));
          for (let e in It) {
            let t = It[e],
              r = n[e];
            this._properties[e] = { ...t, dynamic: r };
          }
          ((this.allowChildren = !0),
            (this.roundPixels = i ?? !1),
            (this.particleChildren = o ?? []));
        }
        addParticle(...e) {
          for (let t = 0; t < e.length; t++) this.particleChildren.push(e[t]);
          return (this.onViewUpdate(), e[0]);
        }
        removeParticle(...e) {
          let t = !1;
          for (let n = 0; n < e.length; n++) {
            let r = this.particleChildren.indexOf(e[n]);
            r > -1 && (this.particleChildren.splice(r, 1), (t = !0));
          }
          return (t && this.onViewUpdate(), e[0]);
        }
        update() {
          this._childrenDirty = !0;
        }
        onViewUpdate() {
          ((this._childrenDirty = !0), super.onViewUpdate());
        }
        get bounds() {
          return zt;
        }
        updateBounds() {}
        destroy(e = !1) {
          if ((super.destroy(e), typeof e == `boolean` ? e : e?.texture)) {
            let t = typeof e == `boolean` ? e : e?.textureSource,
              n = this.texture ?? this.particleChildren[0]?.texture;
            n && n.destroy(t);
          }
          ((this.texture = null), this.shader?.destroy());
        }
        removeParticles(e, t) {
          ((e ??= 0), (t ??= this.particleChildren.length));
          let n = this.particleChildren.splice(e, t - e);
          return (this.onViewUpdate(), n);
        }
        removeParticleAt(e) {
          let t = this.particleChildren.splice(e, 1);
          return (this.onViewUpdate(), t[0]);
        }
        addParticleAt(e, t) {
          return (
            this.particleChildren.splice(t, 0, e),
            this.onViewUpdate(),
            e
          );
        }
        addChild(...e) {
          throw Error(
            `ParticleContainer.addChild() is not available. Please use ParticleContainer.addParticle()`,
          );
        }
        removeChild(...e) {
          throw Error(
            `ParticleContainer.removeChild() is not available. Please use ParticleContainer.removeParticle()`,
          );
        }
        removeChildren(e, t) {
          throw Error(
            `ParticleContainer.removeChildren() is not available. Please use ParticleContainer.removeParticles()`,
          );
        }
        removeChildAt(e) {
          throw Error(
            `ParticleContainer.removeChildAt() is not available. Please use ParticleContainer.removeParticleAt()`,
          );
        }
        getChildAt(e) {
          throw Error(
            `ParticleContainer.getChildAt() is not available. Please use ParticleContainer.getParticleAt()`,
          );
        }
        setChildIndex(e, t) {
          throw Error(
            `ParticleContainer.setChildIndex() is not available. Please use ParticleContainer.setParticleIndex()`,
          );
        }
        getChildIndex(e) {
          throw Error(
            `ParticleContainer.getChildIndex() is not available. Please use ParticleContainer.getParticleIndex()`,
          );
        }
        addChildAt(e, t) {
          throw Error(
            `ParticleContainer.addChildAt() is not available. Please use ParticleContainer.addParticleAt()`,
          );
        }
        swapChildren(e, t) {
          throw Error(
            `ParticleContainer.swapChildren() is not available. Please use ParticleContainer.swapParticles()`,
          );
        }
        reparentChild(...e) {
          throw Error(
            `ParticleContainer.reparentChild() is not available with the particle container`,
          );
        }
        reparentChildAt(e, t) {
          throw Error(
            `ParticleContainer.reparentChildAt() is not available with the particle container`,
          );
        }
      }),
      (Bt.defaultOptions = {
        dynamicProperties: {
          vertex: !1,
          position: !0,
          rotation: !1,
          uvs: !1,
          color: !1,
        },
        roundPixels: !1,
      }),
      (Vt = Bt));
  }),
  Ut = O(() => {
    (Je(),
      Xe(),
      S(),
      De(),
      ke(),
      L(),
      st(),
      lt(),
      Ke(),
      $e(),
      nt(),
      ce(),
      at(),
      e(),
      Oe(),
      St(),
      z(),
      V(),
      Te(),
      N(),
      pt(),
      Tt(),
      K(),
      Ot(),
      At(),
      Mt(),
      Ft(),
      bt(),
      Ht(),
      G(),
      Lt(),
      U(),
      _t(),
      x(),
      ue(),
      D.add(qe, Ye));
  }),
  q,
  Wt = O(() => {
    q = {
      rounds: 5,
      roundSeconds: [30, 35, 40, 45, 60],
      heroStartLevel: (e) => 1 + 2 * e,
      heroXpToNext: (e) => 10 * e ** 1.5,
      heroHp: (e) => 100 * 1.18 ** (e - 1),
      heroDmg: (e) => 10 * 1.15 ** (e - 1),
      heroHpScale: [1, 22.5, 31, 35, 46],
      heroLevelHpGain: 0.12,
      heroMaxLevelsPerRound: 3,
      heroSpeed: 62,
      heroSpeedPerLevel: 2.5,
      heroWhirlEvery: 1.15,
      heroWhirlRadius: 46,
      heroLootRadius: 150,
      heroMagnet: (e) => 26 + 3 * e,
      heroPotions: 2,
      dashWindup: 0.4,
      dashCooldown: [99, 5.5, 4.8, 4.2, 3.6],
      dashSpeed: 620,
      dashTime: 0.24,
      dashMinTrail: 170,
      dashWindAngle: 2.8,
      eliteShieldRound: 4,
      eliteShield: 2,
      escapeSpeedMul: 1.6,
      bounty: (e) => 50 * 1.45 ** e,
      pitsPerRound: [2, 2, 3, 3, 3],
      spawnPerPitPerSec: [16, 20, 24, 32, 40],
      roundCap: [650, 1e3, 1400, 1700, 2100],
      round1Prespawn: 450,
      slimeDmg: 1,
      snapSpend: 0.7,
      slimeSpeed: [95, 150],
      slimeHp: 8,
      gemDropChance: 0.15,
      gemCap: 420,
      gemValue: 1,
      refCap: 4e3,
      staminaWidths: 2.8,
      staminaRefill: 1.6,
      snapRefund: 0.7,
      closeRadius: 44,
      liftCloseRadius: 90,
      liftCloseRadiusRound1: 150,
      minLoopLen: 150,
      trailBand: 1,
      comboWindow: 3,
      comboMults: [1, 1.5, 2, 3, 5],
      hitStopMs: (e) => 50 + Math.min(70, e / 12),
      soulsToPick: (e) => 20 * 1.25 ** e,
      pickSlowmo: 0,
      unlocks: [
        { id: `hive`, souls: 700 },
        { id: `tide`, souls: 1800 },
      ],
      capDefault: 6e3,
      capMin: 1500,
      capMax: 12e3,
    };
  });
function Gt() {
  if (document.body.classList.contains("muted")) return;
  if (!X) {
    let e = window.AudioContext || window.webkitAudioContext;
    if (!e) return;
    ((X = new e()),
      (Tn = X.createDynamicsCompressor()),
      (Tn.threshold.value = -14),
      (Tn.ratio.value = 6),
      (Cn = X.createGain()),
      (Cn.gain.value = 0.8),
      (wn = X.createGain()),
      (wn.gain.value = 1),
      wn.connect(Tn),
      Tn.connect(Cn),
      Cn.connect(X.destination),
      (On = wn),
      (En = X.createGain()),
      (En.gain.value = 0.9));
    let t = X.createWaveShaper(),
      n = new Float32Array(1024);
    for (let e = 0; e < 1024; e++) {
      let t = e / 511.5 - 1;
      n[e] = Math.tanh(2.2 * t) / Math.tanh(2.2);
    }
    ((t.curve = n),
      (t.oversample = `2x`),
      En.connect(t),
      t.connect(wn),
      (Z = X.createGain()),
      (Z.gain.value = 0.42),
      (Dn = X.createGain()),
      (Dn.gain.value = 1),
      Z.connect(Dn),
      Dn.connect(Tn));
    for (let e of [`bass`, `pizz`, `drums`, `choir`]) {
      let t = X.createGain();
      ((t.gain.value = +(e === `bass` || e === `pizz`)),
        t.connect(Z),
        ($[e] = t));
    }
    (gn(), (kn = X.createBuffer(1, X.sampleRate, X.sampleRate)));
    let r = kn.getChannelData(0);
    for (let e = 0; e < r.length; e++) r[e] = Math.random() * 2 - 1;
  }
  X.state !== `running` && X.resume().catch(() => {});
}
function Kt() {
  X && X.state === `running` && X.suspend().catch(() => {});
}
function qt(e, t) {
  if (!X) return !1;
  let n = X.currentTime,
    r = (An[e] ||= []).filter((e) => e > n);
  return ((An[e] = r), !(r.length >= t));
}
function Jt(e, t) {
  (An[e] ||= []).push(t);
}
function J(e, t, n, r, i, a, o = On, s = 0.004) {
  let c = X.createOscillator(),
    l = X.createGain();
  return (
    (c.type = e),
    c.frequency.setValueAtTime(t, r),
    n !== t && c.frequency.exponentialRampToValueAtTime(Math.max(1, n), r + i),
    l.gain.setValueAtTime(1e-4, r),
    l.gain.exponentialRampToValueAtTime(a, r + s),
    l.gain.exponentialRampToValueAtTime(1e-4, r + i),
    c.connect(l),
    l.connect(o),
    c.start(r),
    c.stop(r + i + 0.02),
    c
  );
}
function Y(e, t, n, r, i, a, o = 1, s = On) {
  let c = X.createBufferSource();
  ((c.buffer = kn), (c.loop = !0));
  let l = X.createBiquadFilter();
  ((l.type = r),
    (l.Q.value = o),
    l.frequency.setValueAtTime(i, e),
    l.frequency.exponentialRampToValueAtTime(Math.max(20, a), e + t));
  let u = X.createGain();
  (u.gain.setValueAtTime(1e-4, e),
    u.gain.exponentialRampToValueAtTime(n, e + 0.005),
    u.gain.exponentialRampToValueAtTime(1e-4, e + t),
    c.connect(l),
    l.connect(u),
    u.connect(s),
    c.start(e, Math.random() * 0.5),
    c.stop(e + t + 0.02));
}
function Yt() {
  if (!X || Q) return;
  let e = X.currentTime,
    t = X.createOscillator();
  ((t.type = `sawtooth`), (t.frequency.value = 90));
  let n = X.createBiquadFilter();
  ((n.type = `bandpass`), (n.Q.value = 3), (n.frequency.value = 700));
  let r = X.createGain();
  r.gain.value = 0;
  let i = X.createOscillator();
  ((i.type = `square`), (i.frequency.value = 28));
  let a = X.createGain();
  ((a.gain.value = 0.06),
    i.connect(a),
    a.connect(r.gain),
    t.connect(n),
    n.connect(r),
    r.connect(wn),
    r.gain.setValueAtTime(0.06, e),
    t.start(),
    i.start(),
    (Q = { o: t, f: n, g: r, lfo: i, lg: a }));
}
function Xt(e, t) {
  if (!X || !Q) return;
  let n = X.currentTime;
  (Q.o.frequency.setTargetAtTime(80 + e * 260, n, 0.03),
    Q.f.frequency.setTargetAtTime(500 + e * 2200, n, 0.03),
    Q.lfo.frequency.setTargetAtTime(18 + Math.min(40, t / 20), n, 0.05));
  let r = Math.min(0.09, 0.02 + t / 9e3);
  (Q.g.gain.setTargetAtTime(r, n, 0.02), Q.lg.gain.setTargetAtTime(r, n, 0.02));
}
function Zt() {
  if (!X || !Q) return;
  let e = Q;
  Q = null;
  let t = X.currentTime;
  (e.g.gain.cancelScheduledValues(t),
    e.lg.gain.cancelScheduledValues(t),
    e.g.gain.setValueAtTime(0, t),
    e.lg.gain.setValueAtTime(0, t),
    e.o.stop(t + 0.03),
    e.lfo.stop(t + 0.03));
}
function Qt(e, t) {
  if (!X) return;
  let n = X.currentTime + 0.005;
  (xn(), (On = En), J(`sine`, 62, 44, n, 0.38 + t * 0.15, 0.7));
  let r = 2 ** (jn[Math.min(e * 2, 6)] / 12);
  (J(`sine`, 150 * r, 38, n, 0.32 + t * 0.15, 0.9),
    J(`triangle`, 95 * r, 45, n, 0.18, 0.4),
    Y(n + 0.01, 0.2, 0.5, `lowpass`, 2400, 260, 9),
    J(`square`, 420 * r, 120 * r, n + 0.015, 0.12, 0.12),
    Y(n, 0.035, 0.6, `highpass`, 3e3, 2500, 0.7));
  let i = [0, 2, 4].map((t) => Mn(t + e, 261.63));
  for (let r of i)
    for (let i of [-6, 6]) {
      let a = X.createOscillator();
      ((a.type = `sawtooth`), (a.frequency.value = r), (a.detune.value = i));
      let o = X.createBiquadFilter();
      ((o.type = `bandpass`), (o.frequency.value = 900), (o.Q.value = 4));
      let s = X.createGain();
      (s.gain.setValueAtTime(1e-4, n + 0.02),
        s.gain.exponentialRampToValueAtTime(0.05 + 0.03 * t, n + 0.05),
        s.gain.exponentialRampToValueAtTime(1e-4, n + 0.42 + e * 0.05),
        a.connect(o),
        o.connect(s),
        s.connect(wn),
        a.start(n + 0.02),
        a.stop(n + 0.6));
    }
  ((On = wn),
    e >= 4 &&
      (Y(n + 0.06, 0.9, 0.18, `bandpass`, 500, 380, 2.5),
      Y(n + 0.06, 0.9, 0.12, `bandpass`, 900, 700, 3)));
}
function $t(e) {
  if (!X || !qt(`tick`, 3)) return;
  let t = X.currentTime;
  (Jt(`tick`, t + 0.04),
    J(
      `square`,
      600 * 2 ** (Math.min(e, 30) / 24),
      600 * 2 ** (Math.min(e, 30) / 24),
      t,
      0.035,
      0.05,
    ));
}
function en(e) {
  if (!X || !qt(`chime`, 6)) return;
  let t = X.currentTime;
  Jt(`chime`, t + 0.3);
  let n = Mn(Math.min(e, 20), 783.99 / 2 ** (7 / 12));
  (J(`sine`, n, n, t, 0.5, 0.12),
    J(`sine`, n * 2.01, n * 2.01, t, 0.25, 0.04),
    J(`triangle`, n * 3, n * 3, t, 0.08, 0.02));
}
function tn() {
  if (!X) return;
  let e = X.currentTime;
  (J(`sawtooth`, 220, 70, e, 0.35, 0.18),
    J(`square`, 330, 110, e, 0.18, 0.06),
    [392, 370, 349, 311].forEach((t, n) =>
      J(
        `sawtooth`,
        t / 2,
        (t / 2) * (n === 3 ? 0.94 : 1),
        e + 0.18 + n * 0.13,
        n === 3 ? 0.4 : 0.13,
        0.07,
      ),
    ));
}
function nn() {
  if (!X) return;
  let e = X.currentTime;
  Y(e, 0.4, 0.15, `bandpass`, 300, 2400, 2);
}
function rn() {
  if (!X) return;
  let e = X.currentTime;
  (J(`sine`, 1568, 1568, e, 0.6, 0.12),
    J(`sine`, 2350, 2350, e, 0.3, 0.05),
    J(`sawtooth`, 196, 196, e + 0.04, 0.25, 0.08),
    J(`sawtooth`, 247, 247, e + 0.04, 0.25, 0.06));
}
function an() {
  if (!X || !qt(`clang`, 2)) return;
  let e = X.currentTime;
  (Jt(`clang`, e + 0.1),
    J(`square`, 1800, 1200, e, 0.12, 0.05),
    J(`triangle`, 2650, 2400, e, 0.2, 0.05));
}
function on() {
  if (!X || !qt(`squish`, 4)) return;
  let e = X.currentTime;
  (Jt(`squish`, e + 0.08),
    Y(e, 0.07, 0.12, `lowpass`, 1400 * (0.92 + Math.random() * 0.16), 300, 5));
}
function sn() {
  if (!X || !qt(`blip`, 2)) return;
  let e = X.currentTime;
  Jt(`blip`, e + 0.12);
  let t = 0.92 + Math.random() * 0.16;
  J(`sine`, 300 * t, 520 * t, e, 0.06, 0.025);
}
function cn() {
  if (!X) return;
  let e = X.currentTime;
  (Y(e, 0.4, 0.4, `highpass`, 5e3, 1500, 1),
    J(`triangle`, 1200, 300, e, 0.3, 0.1));
}
function ln() {
  if (!X) return;
  let e = X.currentTime + 0.25;
  (Y(e, 0.18, 0.35, `bandpass`, 3e3, 400, 4),
    Y(e + 0.12, 0.15, 0.3, `bandpass`, 500, 2600, 4),
    Y(e + 0.3, 1.6, 0.22, `bandpass`, 700, 500, 1.2),
    Y(e + 0.3, 1.6, 0.15, `bandpass`, 1500, 1100, 1.5),
    [0, 4, 7, 12].forEach((t, n) =>
      J(
        `sawtooth`,
        261.63 * 2 ** (t / 12),
        261.63 * 2 ** (t / 12),
        e + 0.3 + n * 0.07,
        0.8,
        0.06,
      ),
    ),
    J(`sine`, 110, 40, e + 0.3, 0.6, 0.6));
}
function un() {
  if (!X) return;
  let e = X.currentTime;
  (J(`sine`, 90, 40, e, 0.4, 0.6),
    Y(e + 0.05, 0.25, 0.35, `highpass`, 2500, 900, 1));
}
function dn() {
  if (!X) return;
  let e = X.currentTime;
  J(`sine`, 880, 1320, e, 0.06, 0.06);
}
function fn() {
  if (!X) return;
  let e = X.currentTime;
  Y(e, 0.25, 0.1, `bandpass`, 800, 3e3, 2);
}
function pn() {
  if (!X) return;
  let e = X.currentTime;
  [0, 2, 4, 7].forEach((t, n) =>
    J(`triangle`, Mn(t), Mn(t), e + n * 0.05, 0.3, 0.08),
  );
}
function mn(e) {
  if (!X) return;
  let t = X.currentTime;
  ((e ? [0, 4, 7, 12] : [0, 3, 7, 10]).forEach((e, n) =>
    J(
      `triangle`,
      261.63 * 2 ** (e / 12),
      261.63 * 2 ** (e / 12),
      t + n * 0.09,
      1.4,
      0.09,
    ),
  ),
    J(`sine`, 65, 65, t, 1.5, 0.3));
}
function hn() {
  if (!X) return;
  let e = X.currentTime;
  (J(`square`, 392, 392, e, 0.1, 0.05),
    J(`square`, 523, 523, e + 0.12, 0.18, 0.05));
}
function gn() {
  !In &&
    X &&
    ((In = !0), (Ln = X.currentTime + 0.1), (Rn = 0), setInterval(_n, 25));
}
function _n() {
  if (X && X.state === `running`)
    for (; Ln < X.currentTime + 0.12;)
      (yn(Rn, Ln), (Ln += Nn / 2), (Rn = (Rn + 1) % 32));
}
function vn(e, t = Fn) {
  return t * 2 ** (e / 12);
}
function yn(e, t) {
  let n = e >> 3,
    r = Pn[n],
    i = e & 7;
  ((i === 0 || i === 4) &&
    J(
      `triangle`,
      vn(r[0] - 12),
      vn(r[0] - 12),
      t,
      Nn * 0.9,
      0.35,
      $.bass,
      0.01,
    ),
    i === 7 &&
      J(
        `triangle`,
        vn(r[0] - 5),
        vn(r[0] - 5),
        t,
        Nn * 0.4,
        0.25,
        $.bass,
        0.01,
      ));
  let a = r[[0, 1, 2, 1, 0, 2, 1, 2][i]] + 12;
  if (
    (J(`triangle`, vn(a), vn(a), t, 0.14, 0.12, $.pizz, 0.003),
    J(`sine`, vn(a + 12), vn(a + 12), t, 0.06, 0.04, $.pizz, 0.002),
    (i === 0 || i === 4) && J(`sine`, 120, 45, t, 0.18, 0.6, $.drums, 0.002),
    (i === 2 || i === 6) &&
      Y(t, 0.12, 0.22, `bandpass`, 1800, 1200, 0.8, $.drums),
    Y(t, 0.03, 0.06, `highpass`, 8e3, 7e3, 0.7, $.drums),
    i === 0)
  )
    for (let e of r)
      for (let n of [-7, 7]) {
        let r = X.createOscillator();
        ((r.type = `sawtooth`),
          (r.frequency.value = vn(e + 12)),
          (r.detune.value = n));
        let i = X.createBiquadFilter();
        ((i.type = `bandpass`), (i.frequency.value = 800), (i.Q.value = 3));
        let a = X.createGain();
        (a.gain.setValueAtTime(1e-4, t),
          a.gain.exponentialRampToValueAtTime(0.05, t + 0.25),
          a.gain.exponentialRampToValueAtTime(1e-4, t + Nn * 4),
          r.connect(i),
          i.connect(a),
          a.connect($.choir),
          r.start(t),
          r.stop(t + Nn * 4 + 0.05));
      }
}
function bn(e) {
  if (!X || !$.drums) return;
  let t = `${e >= 1}|${e >= 3}`;
  if (t === zn) return;
  zn = t;
  let n = X.currentTime;
  ($.drums.gain.setTargetAtTime(+(e >= 1), n, 0.15),
    $.choir.gain.setTargetAtTime(+(e >= 3), n, 0.25));
}
function xn() {
  if (!Dn) return;
  let e = X.currentTime;
  (Dn.gain.cancelScheduledValues(e),
    Dn.gain.setValueAtTime(Dn.gain.value, e),
    Dn.gain.linearRampToValueAtTime(0.63, e + 0.02),
    Dn.gain.setTargetAtTime(1, e + 0.25, 0.15));
}
function Sn(e) {
  Z && Z.gain.setTargetAtTime(0.42 * e, X.currentTime, 0.2);
}
var X,
  Cn,
  wn,
  Tn,
  En,
  Z,
  Dn,
  On,
  kn,
  Q,
  An,
  jn,
  Mn,
  $,
  Nn,
  Pn,
  Fn,
  In,
  Ln,
  Rn,
  zn,
  Bn = O(() => {
    ((X = null),
      (Q = null),
      (An = {}),
      (jn = [0, 2, 4, 5, 7, 9, 11]),
      (Mn = (e, t = 523.25) =>
        t * 2 ** ((jn[((e % 7) + 7) % 7] + 12 * Math.floor(e / 7)) / 12)),
      ($ = {}),
      (Nn = 60 / 112),
      (Pn = [
        [0, 4, 7],
        [9, 12, 16],
        [5, 9, 12],
        [7, 11, 14],
      ]),
      (Fn = 130.81),
      (In = !1),
      (Ln = 0),
      (Rn = 0),
      (zn = ``));
  });
export default async function startHunt() {
  (Ut(), Wt(), Bn());
  const brood = window.brood;
  const keep = new Image();
  keep.src = new URL("../keep.webp", import.meta.url);
  await keep.decode().catch(() => {});
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const names = ["Squire", "Lancer", "Vanguard", "Warden", "King"];
  if (brood.name === "Frost") {
    q.heroSpeed *= 0.75;
    q.heroSpeedPerLevel *= 0.75;
    q.dashSpeed *= 0.75;
  }
  if (brood.name === "Sprout")
    q.spawnPerPitPerSec = q.spawnPerPitPerSec.map((rate) => rate * 1.35);
  const crown = document.getElementById("crown");
  let crownX = 0,
    crownY = 0,
    crownWait = 0,
    blast = 0;
  const lineMeter = document.querySelector("#ink meter");

  var e = new URLSearchParams(location.search),
    t = e.has(`debug`) || e.has(`fps`),
    n = (e, t, n) => (e < t ? t : e > n ? n : e),
    r = n(+(e.get(`cap`) || 0) || q.capDefault, 200, q.capMax),
    i = !e.has(`cap`),
    a = (e) => document.getElementById(e),
    o = (e) => Math.round(e).toLocaleString(`en-US`);
  for (let e of [
    `touchmove`,
    `gesturestart`,
    `gesturechange`,
    `dblclick`,
    `contextmenu`,
  ])
    document.addEventListener(
      e,
      (e) => {
        e.target.closest?.(`#cards,#end,#pause`) || e.preventDefault();
      },
      { passive: !1 },
    );
  document.addEventListener(
    `touchstart`,
    (e) => {
      e.touches.length > 1 && e.preventDefault();
    },
    { passive: !1 },
  );
  var s = innerWidth,
    c = innerHeight,
    l = 160,
    d = c - 40,
    f = c - 90,
    m = 16,
    h = 0,
    g = 0,
    _ = new Uint16Array(1),
    v = new Uint8Array(1),
    y = new Int16Array(1),
    ee = new Float32Array(1),
    te = new Float32Array(1),
    b = new dt();
  (await b.init({
    width: s,
    height: c,
    background: `#1b1530`,
    antialias: !0,
    resolution: Math.min(2, devicePixelRatio || 1),
    autoDensity: !0,
    powerPreference: `high-performance`,
    preference: `webgl`,
  }),
    a(`game`).appendChild(b.canvas),
    b.canvas.addEventListener(`webglcontextlost`, () =>
      setTimeout(() => location.reload(), 300),
    ));
  var x = document.createElement(`canvas`);
  ((x.width = 256), (x.height = 64));
  {
    let e = x.getContext(`2d`);
    (e.save(),
      e.translate(24, 26),
      (e.fillStyle = `#1a0f22`),
      e.beginPath(),
      e.ellipse(0, 2, 21, 19, 0, 0, Math.PI * 2),
      e.fill());
    let t = e.createRadialGradient(-6, -8, 2, 0, 0, 20);
    t.addColorStop(0, brood.palette[0]);
    t.addColorStop(0.6, brood.palette[1]);
    t.addColorStop(1, brood.palette[2]);
    e.fillStyle = t;
    e.beginPath();
    e.ellipse(0, 1, 18, 16, 0, 0, 7);
    e.fill();
    e.fillStyle = "#10112a";
    e.fill(
      new Path2D(
        "M-13 -5 L-3 -1 Q-9 10 -13 -5 M13 -5 L3 -1 Q9 10 13 -5 M-6 5 Q0 7 6 5 Q0 16 -6 5",
      ),
    );
    e.fillStyle = "#fff";
    e.beginPath();
    e.ellipse(-6, -10, 5, 2, -0.4, 0, 7);
    e.fill();
    e.restore();
    let n = e.createRadialGradient(72, 24, 0, 72, 24, 24);
    (n.addColorStop(0, `rgba(10,4,20,0.9)`),
      n.addColorStop(1, `rgba(10,4,20,0)`),
      (e.fillStyle = n),
      e.fillRect(48, 0, 48, 48),
      e.save(),
      e.translate(108, 12),
      (e.fillStyle = `#063a4a`),
      e.beginPath(),
      e.moveTo(0, -11),
      e.lineTo(9, 0),
      e.lineTo(0, 11),
      e.lineTo(-9, 0),
      e.fill(),
      (e.fillStyle = `#3ee6ff`),
      e.beginPath(),
      e.moveTo(0, -8),
      e.lineTo(6.5, 0),
      e.lineTo(0, 8),
      e.lineTo(-6.5, 0),
      e.fill(),
      (e.fillStyle = `#d8fdff`),
      e.beginPath(),
      e.moveTo(0, -8),
      e.lineTo(3, -1),
      e.lineTo(-3, -1),
      e.fill(),
      e.restore(),
      e.save(),
      e.translate(152, 24),
      (e.fillStyle = `#fff`),
      e.beginPath());
    for (let t = 0; t < 14; t++) {
      let n = (t / 14) * Math.PI * 2,
        r = 9 + ((t * 7) % 5) * 2.6;
      e.lineTo(Math.cos(n) * r, Math.sin(n) * r);
    }
    e.fill();
    for (let t = 0; t < 6; t++) {
      let n = t * 1.1,
        r = 16 + (t % 3) * 3;
      (e.beginPath(),
        e.arc(Math.cos(n) * r, Math.sin(n) * r, 2.5 + (t % 2) * 1.5, 0, 7),
        e.fill());
    }
    e.restore();
    let r = e.createRadialGradient(212, 20, 2, 212, 20, 20);
    (r.addColorStop(0, `rgba(120,240,255,0.95)`),
      r.addColorStop(0.45, `rgba(62,230,255,0.45)`),
      r.addColorStop(1, `rgba(62,230,255,0)`),
      (e.fillStyle = r),
      e.fillRect(192, 0, 40, 40),
      e.save(),
      e.translate(212, 20),
      (e.fillStyle = `#04303d`),
      e.beginPath(),
      e.moveTo(0, -11),
      e.lineTo(9, 0),
      e.lineTo(0, 11),
      e.lineTo(-9, 0),
      e.fill(),
      (e.fillStyle = `#5ff0ff`),
      e.beginPath(),
      e.moveTo(0, -8),
      e.lineTo(6.5, 0),
      e.lineTo(0, 8),
      e.lineTo(-6.5, 0),
      e.fill(),
      (e.fillStyle = `#ffffff`),
      e.beginPath(),
      e.moveTo(0, -8),
      e.lineTo(3, -1),
      e.lineTo(-3, -1),
      e.fill(),
      e.restore());
    let i = e.createRadialGradient(184, 8, 0, 184, 8, 8);
    (i.addColorStop(0, `#fff`),
      i.addColorStop(1, `rgba(255,255,255,0)`),
      (e.fillStyle = i),
      e.fillRect(176, 0, 16, 16));
  }
  var ne = ye.from(x),
    re = (e, t, n, r) =>
      new ye({ source: ne.source, frame: new oe(e, t, n, r) }),
    ie = re(0, 0, 48, 48),
    ae = re(48, 0, 48, 48),
    se = re(192, 0, 40, 40),
    ce = re(128, 0, 48, 48),
    le = re(176, 0, 16, 16),
    ue = new p();
  b.stage.addChild(ue);
  var de = new u();
  ue.addChild(de);
  var fe = new ze();
  ue.addChild(fe);
  var S = (e, t) => new Vt({ texture: e, dynamicProperties: t }),
    pe = S(ce, { position: !1, vertex: !1, rotation: !1, uvs: !1, color: !0 }),
    me = S(ae, { position: !0, vertex: !1, rotation: !1, uvs: !1, color: !1 }),
    he = S(se, { position: !0, vertex: !0, rotation: !1, uvs: !1, color: !1 }),
    ge = S(ie, { position: !0, vertex: !0, rotation: !1, uvs: !1, color: !0 }),
    _e = S(le, { position: !0, vertex: !0, rotation: !1, uvs: !1, color: !0 }),
    ve = new ze(),
    C = new ze(),
    be = new ze(),
    xe = new ze(),
    Se = new p();
  ue.addChild(pe, me, ge, he, ve, C, be, Se, xe, _e);
  for (let e of [pe, me, he, ge, _e])
    e.boundsArea = new oe(-200, -200, 4e3, 4e3);
  var Ce = new ze();
  {
    const steel = 0xe1ecff,
      shade = 0x8094c0,
      outline = 0x080c24,
      gold = 0xffc541;
    const plate = (points, color, width = 2) =>
      Ce.poly(points)
        .fill(color)
        .stroke({ width, color: outline, join: "round" });
    Ce.ellipse(0, 18, 21, 6).fill({ color: 0, alpha: 0.6 });
    plate([-13, 0, 9, 0, 17, 19, 2, 15, -14, 20], 0xda2847);
    plate([-10, 1, 9, 1, 10, 18, 3, 18, 0, 12, -4, 18, -12, 18], shade);
    plate([-14, 4, -26, -12, -26, -20, -18, -15, -10, 2], steel);
    plate([-19, 3, -10, -4, -8, -1, -17, 6], gold);
    plate(
      [
        -5, -12, -9, -24, -3, -31, 11, -33, 19, -25, 18, -17, 12, -23, 4, -23,
        2, -12,
      ],
      0xff2944,
    );
    Ce.poly([-6, -25, -2, -30, 9, -31, 13, -28, 1, -28]).fill(0xff9083);
    plate(
      [-16, 0, -16, -13, -9, -20, 0, -22, 10, -19, 16, -12, 15, 2, 0, 10],
      steel,
      2.6,
    );
    Ce.poly([0, -20, 10, -17, 14, -11, 13, 1, 0, 8]).fill(shade);
    plate([-16, -11, 0, -5, 15, -11, 14, -4, 0, 2, -15, -4], outline, 1);
    Ce.poly([-13, -8, -3, -5, -5, -3, -10, -4, -13, -8]).fill(0xffca32);
    Ce.poly([13, -8, 3, -5, 5, -3, 10, -4]).fill(0xffca32);
    Ce.poly([0, -21, 3, -10, 0, 6, -3, -10]).fill(0xffffff);
    Ce.circle(15, 8, 10).fill(gold).stroke({ width: 2, color: outline });
    Ce.circle(15, 8, 7)
      .fill(0x394774)
      .poly([15, 1, 17, 6, 22, 8, 17, 10, 15, 15, 13, 10, 8, 8, 13, 6])
      .fill(gold);
  }
  Se.addChild(Ce);
  var w = new ze();
  Se.addChild(w);
  function we() {
    (w.clear(),
      L.shield <= 0 ||
        (w
          .circle(0, 0, 31)
          .fill({ color: 8377599, alpha: 0.2 })
          .circle(0, 0, 31)
          .stroke({ width: 3.5, color: 12577279, alpha: 0.95 }),
        L.shield < q.eliteShield &&
          (w
            .moveTo(-22, -21)
            .lineTo(-8, -6)
            .lineTo(-13, 4)
            .lineTo(2, 13)
            .lineTo(6, 28)
            .stroke({ width: 3, color: 16777215, alpha: 1 }),
          w
            .moveTo(-8, -6)
            .lineTo(8, -14)
            .lineTo(20, -22)
            .stroke({ width: 2.5, color: 16777215, alpha: 1 }),
          w
            .moveTo(2, 13)
            .lineTo(18, 10)
            .lineTo(28, 14)
            .stroke({ width: 2, color: 16777215, alpha: 0.9 }))));
  }
  function Te() {
    let e = document.createElement(`canvas`);
    ((e.width = Math.ceil(s)), (e.height = Math.ceil(c)));
    let t = e.getContext(`2d`),
      n = t.createRadialGradient(
        s / 2,
        c * 0.5,
        40,
        s / 2,
        c * 0.5,
        Math.max(s, c) * 0.75,
      );
    (n.addColorStop(0, `#2b2148`),
      n.addColorStop(1, `#120d22`),
      (t.fillStyle = n),
      t.fillRect(0, 0, s, c),
      (t.fillStyle = `rgba(255,255,255,0.025)`));
    for (let e = 0; e < (s * c) / 900; e++)
      (t.beginPath(),
        t.arc(
          Math.random() * s,
          Math.random() * c,
          Math.random() * 2 + 0.5,
          0,
          7,
        ),
        t.fill());
    if (keep.naturalWidth) {
      t.drawImage(keep, 0, 0, s, c);
    }
    const old = de.texture;
    de.texture = ye.from(e);
    if (old.source.resource instanceof HTMLCanvasElement) old.destroy(true);
  }
  var T = q.capMax + 600,
    E = new Float32Array(T),
    D = new Float32Array(T),
    Ee = new Float32Array(T),
    O = new Float32Array(T),
    k = new Uint8Array(T),
    De = new Float32Array(T),
    Oe = new Float32Array(T),
    ke = new Float32Array(T),
    Ae = new Float32Array(T),
    je = new Float32Array(T),
    Me = new Float32Array(T),
    Ne = new Float32Array(T),
    Pe = new Float32Array(T),
    Fe = new Float32Array(T),
    A = new Uint32Array(T),
    j = 0,
    Ie = [],
    Le = [];
  for (let e = 0; e < T; e++)
    (Ie.push(
      new Pt({
        texture: ie,
        anchorX: 0.5,
        anchorY: 0.5,
        scaleX: 0.42,
        scaleY: 0.42,
      }),
    ),
      e % 3 == 0 &&
        Le.push(
          new Pt({
            texture: ae,
            anchorX: 0.5,
            anchorY: 0.4,
            scaleX: 1.6,
            scaleY: 1.2,
            alpha: 0.55,
          }),
        ));
  var Re = 700,
    M = new Float32Array(Re),
    N = new Float32Array(Re),
    Be = new Float32Array(Re),
    Ve = new Float32Array(Re),
    P = new Uint8Array(Re),
    He = new Float32Array(Re),
    Ue = new Float32Array(Re),
    We = new Float32Array(Re),
    Ge = new Float32Array(Re),
    F = 0,
    Ke = [];
  for (let e = 0; e < Re; e++)
    Ke.push(
      new Pt({
        texture: se,
        anchorX: 0.5,
        anchorY: 0.5,
        scaleX: 0.8,
        scaleY: 0.8,
      }),
    );
  var qe = 700,
    Je = 0,
    Ye = new Float32Array(qe),
    Xe = [];
  for (let e = 0; e < qe; e++) {
    let e = new Pt({
      texture: ce,
      anchorX: 0.5,
      anchorY: 0.5,
      x: -999,
      y: -999,
      alpha: 0,
      tint: 8374574,
    });
    (Xe.push(e), pe.addParticle(e));
  }
  var Ze = 1400,
    Qe = 0,
    $e = new Float32Array(Ze),
    et = new Float32Array(Ze),
    tt = new Float32Array(Ze),
    nt = new Float32Array(Ze),
    rt = new Float32Array(Ze),
    it = new Float32Array(Ze),
    at = new Float32Array(Ze),
    ot = [];
  for (let e = 0; e < Ze; e++) {
    let e = new Pt({
      texture: le,
      anchorX: 0.5,
      anchorY: 0.5,
      x: -999,
      y: -999,
      alpha: 0,
    });
    (ot.push(e), _e.addParticle(e));
  }
  function st(e, t, n) {
    let r = e.particleChildren;
    if (r.length !== n) {
      if (r.length < n) for (let e = r.length; e < n; e++) r.push(t[e]);
      else r.length = n;
      e.update();
    }
  }
  function sigil(path, color) {
    return `<svg aria-hidden="true" viewBox="0 0 40 40" fill="none" stroke="${color}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"><path d="${path}"/></svg>`;
  }
  var ct = [
      {
        id: `fig8`,
        name: `Figure Eight`,
        icon: sigil("M20 20C-3 -10 -3 50 20 20S43 50 20 20", "#83ebff"),
        desc: [
          `Draw an 8: both loops snap`,
          `2nd loop hits 80%`,
          `2nd loop hits 100%`,
        ],
      },
      {
        id: `echo`,
        name: `Echo Snap`,
        icon: sigil(
          "M7 18A13 13 0 0 1 31 13L32 6M31 13H23M33 22A13 13 0 0 1 9 27L8 34M9 27H17",
          "#ffba69",
        ),
        desc: [`Every snap hits again (50%)`, `Echo hits 65%`, `Echo hits 80%`],
      },
      {
        id: `leash`,
        name: `Long Leash`,
        icon: sigil(
          "M4 23C10 -10 30 50 36 17M4 31C10 -2 30 58 36 25",
          "#94ffba",
        ),
        desc: [`Line 30% longer`, `Line 60% longer`, `Line 90% longer`],
      },
      {
        id: `quick`,
        name: `Quick Draw`,
        icon: sigil("M25 3L6 23H18L15 37L34 16H22Z", "#ffd84b"),
        desc: [
          `+1 s to keep a combo`,
          `+2 s to keep a combo`,
          `+3 s to keep a combo`,
        ],
      },
      {
        id: `tide`,
        name: `Swarm Tide`,
        icon: sigil(
          "M3 30Q11 36 20 30T37 30M5 24C13 21 9 3 32 9Q17 13 31 23Q25 21 19 25T5 24Z",
          "#82c2ff",
        ),
        desc: [
          `Each snap: +30 free slimes`,
          `+60 free slimes`,
          `+90 free slimes`,
        ],
      },
      {
        id: `hive`,
        name: `Hive Mind`,
        icon: sigil(
          "M20 4L34 12V28L20 36L6 28V12ZM20 13L26 17V23L20 27L14 23V17Z",
          "#fa9bff",
        ),
        desc: [
          `+3% damage per 50 caught`,
          `+4% per 50 caught`,
          `+5% per 50 caught`,
        ],
      },
    ],
    lt = () => {
      try {
        return +(localStorage.getItem(`horde_life`) || 0);
      } catch {
        return 0;
      }
    },
    ut = (e) => {
      let t = q.unlocks.find((t) => t.id === e);
      return !t || lt() >= t.souls;
    },
    I = {
      phase: `play`,
      round: 0,
      timeLeft: 30,
      hearts: 3,
      souls: 0,
      soulsTotal: 0,
      soulProg: 0,
      picks: 0,
      pendingPicks: 0,
      combo: -1,
      comboT: 0,
      chimeStep: 0,
      muts: { fig8: 0, echo: 0, leash: 0, quick: 0, tide: 0, hive: 0 },
      stats: {
        snaps: 0,
        heroSnaps: 0,
        biggest: 0,
        bestCombo: 0,
        crushed: 0,
        escaped: 0,
        engulfed: 0,
        firstSnapAt: -1,
        breaks: 0,
        restarts: 0,
        fizzles: 0,
        fizzStam: 0,
      },
      t: 0,
      realT: 0,
      roundT: 0,
      timeScale: 1,
      hitStop: 0,
      slowT: 0,
      phaseT: 0,
      paused: !1,
      ghost: !0,
      idleT: 0,
      pileOn: !1,
      cardsOpen: !1,
      startedAt: performance.now(),
      ghostEight: 0,
      ghostEightT: 0,
    },
    L = {
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      level: 1,
      xp: 0,
      hp: 100,
      maxHp: 100,
      shield: 0,
      potions: 2,
      state: `walk`,
      startLevel: 1,
      baseHp: 100,
      stT: 0,
      dashCd: 3,
      dx: 0,
      dy: 0,
      whirlT: 0.6,
      thinkT: 0,
      gx: 0,
      gy: 0,
      flash: 0,
      squash: 0,
      ring: 0,
      whirlFx: 0,
      hpScale: 1,
      wx: 0,
      wy: 0,
    },
    ft = [],
    pt = [],
    R = { x: 0, y: 0, shake: 0, kx: 0, ky: 0 };
  function mt() {
    ((s = innerWidth), (c = innerHeight), b.renderer.resize(s, c));
    let e = a(`hud`).getBoundingClientRect(),
      t = parseFloat(getComputedStyle(a(`bottom`)).bottom) || 8;
    ((l = e.bottom + (c < 500 ? 16 : 38)),
      (d = c - t - 26),
      (f = d - 40),
      (h = Math.ceil(s / m) + 1),
      (g = Math.ceil(c / m) + 1));
    let n = h * g;
    if (!crown.hidden) placeCrown();
    if (gn.length < n) gn = new Int32Array(n);

    ((_ = new Uint16Array(n)),
      (v = new Uint8Array(n)),
      (y = new Int16Array(n)),
      (ee = new Float32Array(n)),
      (te = new Float32Array(n)),
      Te(),
      ht(q.pitsPerRound[Math.min(I.round, 4)]));
  }
  function ht(e) {
    let t = ft.slice();
    ft.length = 0;
    for (let n = 0; n < e; n++)
      ft.push({
        x: (s * (n + 1)) / (e + 1),
        y: f - (e === 3 && n === 1 ? 14 : 0),
        acc: t[n]?.acc || 0,
        pulse: 0,
      });
  }
  addEventListener(`resize`, () => setTimeout(mt, 50));
  function gt(e, t, n, i, a = !1) {
    if (j >= (a ? r : Cn()) || j >= T) return -1;
    let o = j++;
    return (
      (E[o] = e),
      (D[o] = t),
      (Ee[o] = n),
      (O[o] = i),
      (k[o] = 0),
      (De[o] = 0),
      (Pe[o] = 0),
      (Ne[o] = Math.random() * Math.PI * 2),
      (Fe[o] =
        q.slimeSpeed[0] + Math.random() * (q.slimeSpeed[1] - q.slimeSpeed[0])),
      (A[o] = 0),
      (Ie[o].tint = 16777215),
      o
    );
  }
  function _t(e) {
    let t = --j;
    e !== t &&
      ((E[e] = E[t]),
      (D[e] = D[t]),
      (Ee[e] = Ee[t]),
      (O[e] = O[t]),
      (k[e] = k[t]),
      (De[e] = De[t]),
      (Oe[e] = Oe[t]),
      (ke[e] = ke[t]),
      (Ae[e] = Ae[t]),
      (je[e] = je[t]),
      (Me[e] = Me[t]),
      (Ne[e] = Ne[t]),
      (Pe[e] = Pe[t]),
      (Fe[e] = Fe[t]),
      A[e] !== A[t] && ((A[e] = A[t]), (Ie[e].tint = A[t] || 16777215)));
  }
  function vt(e, t, n = 1, r = 8374574) {
    let i = Xe[Je];
    ((Ye[Je] = 1),
      (Je = (Je + 1) % qe),
      (i.x = e),
      (i.y = t),
      (i.scaleX = i.scaleY = (0.35 + Math.random() * 0.35) * n),
      (i.tint = r),
      (i.alpha = 0.5),
      (yt = !0));
  }
  var yt = !1;
  function bt(e, t, n, r, i, a, o = 16777215) {
    let s = Qe;
    ((Qe = (Qe + 1) % Ze),
      ($e[s] = e),
      (et[s] = t),
      (tt[s] = n),
      (nt[s] = r),
      (rt[s] = it[s] = i),
      (at[s] = a),
      (ot[s].tint = o));
  }
  function xt(e, t) {
    if (F >= q.gemCap) return;
    let n = F++,
      r = Math.random() * Math.PI * 2,
      i = 40 + Math.random() * 80;
    ((M[n] = e),
      (N[n] = t),
      (Be[n] = Math.cos(r) * i),
      (Ve[n] = Math.sin(r) * i - 40),
      (P[n] = 0),
      (He[n] = 0));
  }
  function St(e) {
    let t = --F;
    e !== t &&
      ((M[e] = M[t]),
      (N[e] = N[t]),
      (Be[e] = Be[t]),
      (Ve[e] = Ve[t]),
      (P[e] = P[t]),
      (He[e] = He[t]),
      (Ue[e] = Ue[t]),
      (We[e] = We[t]),
      (Ge[e] = Ge[t]));
  }
  var Ct = (e, t) => n((t / m) | 0, 0, g - 1) * h + n((e / m) | 0, 0, h - 1),
    z = [],
    B = [],
    V = 0,
    H = !1,
    U = 0,
    W = 0,
    G = 1,
    wt = 0,
    Tt = !1,
    Et = 0,
    K = null,
    Dt = 0,
    Ot = 0,
    kt = 0,
    At = -1,
    jt = () => s * q.staminaWidths * (1 + 0.3 * I.muts.leash);
  function Mt(e, t) {
    ((z.length = 0), (B.length = 0), z.push(e), B.push(t), (V = 0), (Tt = !0));
  }
  function Nt(e, t) {
    let n = z.length,
      r = z[n - 1],
      i = B[n - 1],
      a = Math.hypot(e - r, t - i);
    if (a < 7) return;
    let o = Math.ceil(a / 12);
    for (let n = 1; n <= o; n++) {
      if (!H || G <= 0) return;
      let a = z[z.length - 1],
        s = B[B.length - 1],
        c = r + ((e - r) * n) / o,
        l = i + ((t - i) * n) / o,
        u = Math.hypot(c - a, l - s);
      if (
        (z.push(c),
        B.push(l),
        (V += u),
        (G = Math.max(0, G - u / jt())),
        (Tt = !0),
        It())
      )
        return;
    }
  }
  function Ft(e, t, n, r, i, a, o, s) {
    let c = n - e,
      l = r - t,
      u = o - i,
      d = s - a,
      f = c * d - l * u;
    if (Math.abs(f) < 1e-9) return -1;
    let p = ((i - e) * d - (a - t) * u) / f,
      m = ((i - e) * l - (a - t) * c) / f;
    return p >= 0 && p <= 1 && m >= 0 && m <= 1 ? p : -1;
  }
  function It() {
    let e = z.length;
    if (e < 4) return !1;
    let t = z[e - 1],
      n = B[e - 1];
    if (V > q.minLoopLen && Math.hypot(t - z[0], n - B[0]) < q.closeRadius) {
      let t = [];
      for (let n = 0; n < e; n++) t.push(z[n], B[n]);
      return (On(t, 1, !1, !0), Rt(), !0);
    }
    let r = z[e - 2],
      i = B[e - 2];
    for (let a = 0; a < e - 3; a++) {
      let o = Ft(z[a], B[a], z[a + 1], B[a + 1], r, i, t, n);
      if (o >= 0) {
        let t = z[a] + (z[a + 1] - z[a]) * o,
          n = B[a] + (B[a + 1] - B[a]) * o,
          r = [t, n];
        for (let t = a + 1; t < e - 1; t++) r.push(z[t], B[t]);
        if (Lt(r) < 90) continue;
        if ((On(r, 1, !1, !0), I.muts.fig8 > 0 && a >= 3)) {
          let e = [];
          for (let t = 0; t <= a; t++) e.push(z[t], B[t]);
          (e.push(t, n), Lt(e) > 120 && On(e, 0.4 + 0.2 * I.muts.fig8, !1, !1));
        }
        return (Rt(), !0);
      }
    }
    return !1;
  }
  function Lt(e) {
    let t = 0;
    for (let n = 2; n < e.length; n += 2)
      t += Math.hypot(e[n] - e[n - 2], e[n + 1] - e[n - 1]);
    return t;
  }
  function Rt() {
    (wt++,
      (G = Math.min(1, G + (V * q.snapRefund) / jt())),
      (K = { x: z.slice(), y: B.slice(), t: 0.25, color: 16777215 }),
      Mt(U, W));
  }
  function zt() {
    let e = z.length;
    if (e < 4 || V < q.minLoopLen) return !1;
    let t = I.round === 0 ? q.liftCloseRadiusRound1 : q.liftCloseRadius;
    if (Math.hypot(z[e - 1] - z[0], B[e - 1] - B[0]) < t) {
      let t = [];
      for (let n = 0; n < e; n++) t.push(z[n], B[n]);
      return (
        On(t, 1, !1, !0),
        (G = Math.min(1, G + (V * q.snapRefund) / jt())),
        !0
      );
    }
    return !1;
  }
  function Bt(e, t) {
    (I.stats.breaks++, tn(), jn(e, t - 20, `SNAPPED!`, `snapped`));
    for (let e = 0; e < j; e++) {
      if (k[e]) continue;
      let t = Ct(E[e], D[e]);
      y[t] <= 1 &&
        ((Ee[e] += (Math.random() - 0.5) * 420),
        (O[e] += (Math.random() - 0.5) * 420));
    }
    ((K = { x: z.slice(), y: B.slice(), t: 0.35, color: 16731486 }),
      (R.shake = Math.max(R.shake, 6)),
      Mt(U, W));
  }
  var Ht = b.canvas;
  function qt(e, t, n) {
    return I.cardsOpen || I.phase === `end` || At !== -1
      ? !1
      : ((At = e),
        (U = t),
        (W = n),
        (H = !0),
        (wt = 0),
        Mt(U, W),
        Yt(),
        (I.idleT = 0),
        (Ot = performance.now()),
        !0);
  }
  function Jt(e, t) {
    let n = performance.now(),
      r = Math.hypot(e - U, t - W);
    ((U = e),
      (W = t),
      (kt = kt * 0.8 + (0.2 * r) / Math.max(0.008, (n - Ot) / 1e3)),
      Nt(U, W));
  }
  (Ht.addEventListener(`pointerdown`, (e) => {
    if ((Gt(), a(`logo`).classList.add(`off`), I.paused)) nr();
    else {
      if (qt(e.pointerId, e.clientX, e.clientY))
        try {
          Ht.setPointerCapture(e.pointerId);
        } catch {}
      e.preventDefault();
    }
  }),
    Ht.addEventListener(`pointermove`, (e) => {
      if (e.pointerId !== At || !H) return;
      let t = e.getCoalescedEvents ? e.getCoalescedEvents() : [e],
        n = performance.now();
      for (let r of t.length ? t : [e]) {
        let e = Math.hypot(r.clientX - U, r.clientY - W);
        ((U = r.clientX),
          (W = r.clientY),
          (kt = kt * 0.8 + (0.2 * e) / Math.max(0.008, (n - Ot) / 1e3)),
          Nt(U, W));
      }
      ((Ot = n), (I.idleT = 0));
    }));
  var J = (e) => {
    e.pointerId === At && Y();
  };
  function Y() {
    ((At = -1),
      H &&
        ((H = !1),
        Zt(),
        !zt() &&
          z.length > 3 &&
          ((K = { x: z.slice(), y: B.slice(), t: 0.3, color: 10127560 }),
          V > 80 &&
            wt === 0 &&
            (I.stats.fizzles++, G <= 0.02 && I.stats.fizzStam++)),
        (z.length = 0),
        (B.length = 0),
        (V = 0),
        (Tt = !0)));
  }
  (Ht.addEventListener(`pointerup`, J),
    Ht.addEventListener(`pointercancel`, J));
  var gn = new Int32Array(65536);
  function _n() {
    y.fill(32e3);
    let e = z.length;
    if (e < 2) return;
    let t = 0,
      n = 0;
    for (let n = 0; n < e; n++) {
      let e = Ct(z[n], B[n]);
      y[e] !== 0 && ((y[e] = 0), (gn[t++] = e));
    }
    for (; n < t;) {
      let e = gn[n++],
        r = y[e] + 1,
        i = e % h,
        a = (e / h) | 0;
      r > 80 ||
        (i > 0 && y[e - 1] > r && ((y[e - 1] = r), (gn[t++] = e - 1)),
        i < h - 1 && y[e + 1] > r && ((y[e + 1] = r), (gn[t++] = e + 1)),
        a > 0 && y[e - h] > r && ((y[e - h] = r), (gn[t++] = e - h)),
        a < g - 1 && y[e + h] > r && ((y[e + h] = r), (gn[t++] = e + h)));
    }
    for (let e = 0; e < y.length; e++) {
      let t = e % h,
        n = (e / h) | 0,
        r = t > 0 ? y[e - 1] : 32e3,
        i = t < h - 1 ? y[e + 1] : 32e3,
        a = n > 0 ? y[e - h] : 32e3,
        o = n < g - 1 ? y[e + h] : 32e3,
        s = r - i,
        c = a - o;
      (s > 2 && (s = 2),
        s < -2 && (s = -2),
        c > 2 && (c = 2),
        c < -2 && (c = -2));
      let l = Math.hypot(s, c) || 1;
      ((ee[e] = s / l), (te[e] = c / l));
    }
  }
  function vn(e, t, n) {
    let r = !1;
    for (let i = 0, a = n.length - 2; i < n.length; a = i, i += 2) {
      let o = n[i],
        s = n[i + 1],
        c = n[a],
        l = n[a + 1];
      s > t != l > t && e < ((c - o) * (t - s)) / (l - s) + o && (r = !r);
    }
    return r;
  }
  function yn(e, t) {
    v.fill(0);
    let r = 1e9,
      i = -1e9;
    for (let t = 1; t < e.length; t += 2)
      ((r = Math.min(r, e[t])), (i = Math.max(i, e[t])));
    let a = n(Math.floor(r / m), 0, g - 1),
      o = n(Math.ceil(i / m), 0, g - 1),
      s = [];
    for (let t = a; t <= o; t++) {
      let r = t * m + m / 2;
      s.length = 0;
      for (let t = 0, n = e.length - 2; t < e.length; n = t, t += 2) {
        let i = e[t + 1],
          a = e[n + 1];
        i > r != a > r && s.push(e[t] + ((e[n] - e[t]) * (r - i)) / (a - i));
      }
      s.sort((e, t) => e - t);
      for (let e = 0; e + 1 < s.length; e += 2) {
        let r = n(Math.round(s[e] / m), 0, h - 1),
          i = n(Math.round(s[e + 1] / m) - 1, 0, h - 1);
        for (let e = r; e <= i; e++) v[t * h + e] = 1;
      }
    }
    if (t)
      for (let t = 0, n = e.length - 2; t < e.length; n = t, t += 2) {
        let r = e[n],
          i = e[n + 1],
          a = e[t],
          o = e[t + 1],
          s = Math.hypot(a - r, o - i),
          c = Math.max(1, Math.ceil(s / (m / 2)));
        for (let e = 0; e <= c; e++) {
          let t = r + ((a - r) * e) / c,
            n = i + ((o - i) * e) / c,
            s = (t / m) | 0,
            l = (n / m) | 0;
          for (let e = -q.trailBand; e <= q.trailBand; e++)
            for (let t = -q.trailBand; t <= q.trailBand; t++) {
              let n = s + t,
                r = l + e;
              n >= 0 && r >= 0 && n < h && r < g && (v[r * h + n] = 1);
            }
        }
      }
  }
  function xn(e, t, r) {
    let i = 1e9;
    for (let a = 0, o = r.length - 2; a < r.length; o = a, a += 2) {
      let s = r[o],
        c = r[o + 1],
        l = r[a],
        u = r[a + 1],
        d = l - s,
        f = u - c,
        p = d * d + f * f || 1,
        m = n(((e - s) * d + (t - c) * f) / p, 0, 1);
      i = Math.min(i, Math.hypot(e - s - d * m, t - c - f * m));
    }
    return i;
  }
  var X = () => q.roundCap[Math.min(I.round, q.roundCap.length - 1)],
    Cn = () => Math.min(r, X()),
    wn = () => X() / Math.max(Cn(), 1),
    Tn = [],
    En = [],
    Z = [];
  function Dn(e) {
    let t = 0;
    for (let n = 0, r = e.length - 2; n < e.length; r = n, n += 2)
      t += (e[r] + e[n]) * (e[r + 1] - e[n + 1]);
    return Math.abs(t / 2);
  }
  function On(e, t, r, i) {
    if (I.phase === `end`) return null;
    yn(e, !0);
    let a = 0,
      o = 0,
      l = e.length / 2;
    for (let t = 0; t < e.length; t += 2) ((a += e[t]), (o += e[t + 1]));
    ((a /= l), (o /= l));
    let u =
        L.state !== `dead` &&
        L.state !== `gone` &&
        (vn(L.x, L.y, e) || xn(L.x, L.y, e) < 22),
      d = u ? L.x : a,
      f = u ? L.y : o,
      p = 0;
    for (let e = 0; e < j; e++)
      if (!k[e] && v[Ct(E[e], D[e])]) {
        ((k[e] = 1),
          (De[e] = 0),
          (Oe[e] =
            0.16 +
            Math.random() * 0.14 +
            Math.min(0.12, Math.hypot(E[e] - d, D[e] - f) / 2500)),
          (ke[e] = E[e]),
          (Ae[e] = D[e]));
        let t = Math.random() * 6.283,
          n = Math.random() * (u ? 14 : 22);
        ((je[e] = d + Math.cos(t) * n), (Me[e] = f + Math.sin(t) * n), p++);
      }
    let m = 0;
    for (let e = 0; e < F; e++)
      P[e] === 0 &&
        v[Ct(M[e], N[e])] &&
        ((P[e] = 1),
        (He[e] = 0),
        (Ue[e] = m * 0.045),
        (We[e] = M[e]),
        (Ge[e] = N[e]),
        m++);
    if (p === 0 && m === 0 && !u) return null;
    i &&
      (I.combo >= 0 && I.comboT > 0
        ? (I.combo = Math.min(I.combo + 1, q.comboMults.length - 1))
        : ((I.combo = 0), (I.chimeStep = 0)),
      (I.comboT = q.comboWindow + I.muts.quick),
      (I.stats.bestCombo = Math.max(I.stats.bestCombo, I.combo)),
      I.combo > 0 && Pn());
    const stolen =
      u && !r && !L.shield && !crown.hidden && vn(crownX, crownY, e);
    if (stolen) {
      crown.hidden = true;
      crownWait = 6;
      I.crowns++;
      zn(10);
      G = 1;
      jn(crownX, crownY - 12, "×2  +10 souls", "lvl");
    }
    if (u && !r && I.round === 4 && blast <= 1.8) {
      blast = 7;
      jn(L.x, L.y + 50, "Interrupted!", "shield");
    }
    let h = Math.max(0, I.combo),
      g = q.comboMults[h],
      _ = p * wn(),
      y = I.muts.hive
        ? Math.min(0.6, Math.floor(_ / 50) * (0.02 + 0.01 * I.muts.hive))
        : 0,
      ee =
        _ *
        q.slimeDmg *
        g *
        t *
        (1 + y) *
        (stolen ? 2 : 1) *
        (brood.name === "Ember" && h > 0 ? 1.4 : 1),
      te = !1,
      b = !1;
    if (u) {
      if (L.shield > 0 && !r) {
        if ((L.shield--, (te = !0), we(), (L.squash = 0.6), L.shield > 0))
          (an(), cn(), jn(L.x, L.y - 44, `Shield cracked! Again!`, `shield`));
        else {
          (cn(), jn(L.x, L.y - 44, `Shield broken!`, `shield`));
          for (let e = 0; e < 30; e++) {
            let e = Math.random() * 6.283,
              t = 150 + Math.random() * 250;
            bt(L.x, L.y, Math.cos(e) * t, Math.sin(e) * t, 0.5, 1, 12577279);
          }
        }
      } else
        L.shield <= 0 &&
          ((b = !0),
          (L.hp -= ee),
          (L.squash = 1),
          (L.flash = 1),
          an(),
          (L.state === `windup` || L.state === `dash`) &&
            ((L.state = `walk`), (L.dashCd = Math.max(L.dashCd, 1.5))));
      ((I.ghost = !1), I.stats.heroSnaps++);
    }
    (r ||
      (I.stats.snaps++,
      I.stats.firstSnapAt < 0 &&
        (I.stats.firstSnapAt = (performance.now() - I.startedAt) / 1e3)),
      (I.stats.engulfed += p),
      (I.stats.biggest = Math.max(I.stats.biggest, b ? ee : 0)));
    let x = n(_ / 900, 0, 1);
    I.hitStop = Math.max(I.hitStop, (q.hitStopMs(_) / 1e3) * (r ? 0.5 : 1));
    let ne = Math.hypot(a - s / 2, o - c / 2) || 1;
    ((R.kx += ((a - s / 2) / ne) * (4 + 8 * x)),
      (R.ky += ((o - c / 2) / ne) * (4 + 8 * x)),
      (R.shake = Math.max(R.shake, 3 + 9 * x * (r ? 0.5 : 1))),
      Z.push({
        x: d,
        y: f,
        r: 10,
        max: 60 + Math.sqrt(Dn(e)) * 0.6,
        t: 0,
        col: [16777215, 16769101, 16751407, 16738877, 16731486][h],
      }));
    for (let e = 0; e < 24 + 30 * x; e++) {
      let t = Math.random() * 6.283,
        n = 120 + Math.random() * 300;
      bt(
        d,
        f,
        Math.cos(t) * n,
        Math.sin(t) * n,
        0.35 + Math.random() * 0.3,
        0.6 + Math.random() * 0.8,
        e % 3 ? 13172602 : 16777215,
      );
    }
    (Qt(h, x),
      (Dt = 1),
      b
        ? An(d, f - 30, ee, !0, g, m, p, h, r, t)
        : te || jn(a, o - 10, m > 0 ? `+${m} souls` : `missed`, `miss`));
    let re = {
      t: +I.t.toFixed(2),
      round: I.round,
      count: p,
      gems: m,
      heroIn: u,
      hurt: b,
      dmg: b ? Math.round(ee) : 0,
      mult: g,
      isEcho: r,
      shieldHit: te,
      heroHp: Math.round(L.hp),
    };
    if (
      (Tn.push(re),
      Tn.length > 400 && Tn.shift(),
      I.muts.echo > 0 &&
        !r &&
        pt.push({ poly: e.slice(), t: 0.8, power: 0.35 + 0.15 * I.muts.echo }),
      I.muts.tide > 0 && !r)
    )
      for (let e = 0; e < 30 * I.muts.tide; e++) {
        let t = ft[e % ft.length];
        gt(
          t.x + (Math.random() - 0.5) * 20,
          t.y,
          (Math.random() - 0.5) * 200,
          -100 - Math.random() * 200,
        );
      }
    return (u && L.hp <= 0 && L.state !== `dead` && Rn(), re);
  }
  var kn = a(`fx`),
    Q = [];
  function An(e, t, r, i, a, u, d, f, p, m) {
    for (; Q.length >= 6;) Q.shift().remove();
    let h = document.createElement(`div`);
    h.className =
      `pay ` +
      (i ? (f >= 4 ? `t3` : f >= 3 ? `t2` : f >= 1 ? `t1` : `hit`) : `miss`);
    let g =
      r < 0
        ? `Snap him again!`
        : i
          ? `${o(d)} slimes${a > 1 ? ` · ×${a} combo` : ``}${p ? ` · echo` : ``}${m < 1 && !p ? ` · 2nd loop` : ``}`
          : `${o(d)} slimes · missed him!`;
    ((h.innerHTML = `<div class="n">${r < 0 ? `🛡️` : `0`}</div><div class="s">${g}${u ? ` · +${u} souls` : ``}</div>`),
      (h.style.left = n(e, 80, s - 80) + `px`),
      (h.style.top = n(t, l + 30, c - 80) + `px`),
      kn.appendChild(h),
      Q.push(h));
    let _ = h.firstElementChild,
      v =
        r < 0
          ? 0
          : n(0.25 + Math.log10(Math.max(10, r)) * 0.18, 0.35, 0.95) * 1e3,
      y = performance.now(),
      ee = 0,
      te = 0,
      b = i ? `−` : ``,
      x = () => {
        let e = v ? Math.min(1, (performance.now() - y) / v) : 1;
        (r >= 0 && (_.textContent = b + o(r * (1 - (1 - e) ** 2))),
          performance.now() - te > 45 &&
            e < 1 &&
            r >= 0 &&
            ($t(ee++), (te = performance.now())));
        let t = e < 1 ? 1 + 0.25 * Math.sin(e * 20) * (1 - e) : 1;
        ((h.style.transform = `translate(-50%,-50%) scale(${(i ? 1 + Math.min(0.6, f * 0.12) : 0.8) * t})`),
          e < 1
            ? requestAnimationFrame(x)
            : (h.animate(
                [
                  { opacity: 1, transform: h.style.transform },
                  { opacity: 0, transform: `translate(-50%,-120%) scale(0.9)` },
                ],
                { duration: 650, delay: 450, fill: `forwards` },
              ).onfinish = () => {
                h.remove();
                let e = Q.indexOf(h);
                e >= 0 && Q.splice(e, 1);
              }));
      };
    requestAnimationFrame(x);
  }
  function jn(e, t, r, i) {
    let a = document.createElement(`div`);
    ((a.className = `float ` + i),
      (a.textContent = r),
      (a.style.top = n(t, l + 20, c - 60) + `px`),
      kn.appendChild(a));
    let o = Math.min(s / 2 - 8, a.offsetWidth * 0.6 + 10);
    ((a.style.left = n(e, o, s - o) + `px`),
      (a.animate(
        [
          { transform: `translate(-50%,-50%) scale(0.4)`, opacity: 0 },
          {
            transform: `translate(-50%,-50%) scale(1.15)`,
            opacity: 1,
            offset: 0.15,
          },
          {
            transform: `translate(-50%,-50%) scale(1)`,
            opacity: 1,
            offset: 0.7,
          },
          { transform: `translate(-50%,-140%) scale(1)`, opacity: 0 },
        ],
        { duration: 1100 },
      ).onfinish = () => a.remove()));
  }
  function Mn(e, t = ``, n = 1400) {
    let r = a(`banner`);
    ((r.innerHTML = `<div class="b1">${e}</div>${t ? `<div class="b2">${t}</div>` : ``}`),
      r.classList.add(`on`),
      clearTimeout(Mn.t),
      (Mn.t = setTimeout(() => r.classList.remove(`on`), n)));
  }
  var $ = ``;
  function Nn(e) {
    if (e === $) return;
    $ = e;
    let t = a(`goal`);
    ((t.textContent = e),
      t.classList.remove(`pop`),
      t.offsetWidth,
      t.classList.add(`pop`));
  }
  function Pn() {
    let e = a(`combo`);
    (e.classList.remove(`pop`), e.offsetWidth, e.classList.add(`pop`));
  }
  var Fn = [];
  function In(e, t) {
    Fn.push({ t: e, fn: t });
  }
  function Ln(e) {
    for (let t = Fn.length - 1; t >= 0; t--)
      if (((Fn[t].t -= e), Fn[t].t <= 0)) {
        let e = Fn[t].fn;
        (Fn.splice(t, 1), e());
      }
  }
  function Rn() {
    crown.hidden = true;
    ((L.state = `dead`),
      (I.phase = `dying`),
      (I.phaseT = 0),
      (I.pileOn = !0),
      I.stats.crushed++,
      En.push({
        run: I.stats.restarts,
        round: I.round,
        win: !0,
        t: +I.roundT.toFixed(1),
        lv: L.level,
      }),
      (I.hitStop = 0.25),
      (I.slowT = 1),
      Zt(),
      ln(),
      (R.shake = 14));
    let e = 0;
    for (let t = 0; t < j; t++)
      if (k[t] !== 2 && Math.hypot(E[t] - L.x, D[t] - L.y) < 300 && e < 1500) {
        ((k[t] = 2),
          (De[t] = 0),
          (Oe[t] = 0.25 + Math.random() * 0.6),
          (ke[t] = E[t]),
          (Ae[t] = D[t]),
          e++);
        let n = Math.random() * 6.283,
          r = Math.sqrt(Math.random()) * (16 + Math.sqrt(e) * 1.6);
        ((je[t] = L.x + Math.cos(n) * r),
          (Me[t] = L.y + Math.sin(n) * r * 0.8));
      }
    for (let e = 0; e < 60; e++) {
      let t = Math.random() * 6.283,
        n = 100 + Math.random() * 400;
      bt(
        L.x,
        L.y,
        Math.cos(t) * n,
        Math.sin(t) * n,
        0.6 + Math.random() * 0.6,
        1 + Math.random(),
        e % 2 ? 16766826 : 16777215,
      );
    }
    let t = Math.round(q.bounty(I.round));
    In(1, () => {
      (Mn(`KNIGHT CRUSHED!`, `+${t} souls`, 1500), zn(t));
    });
  }
  function zn(e) {
    ((I.souls += e), (I.soulsTotal += e), (I.soulProg += e));
    if (I.round === q.rounds - 1 && I.phase !== "play") return;
    let t = q.soulsToPick(I.picks + I.pendingPicks);
    for (; I.soulProg >= t;)
      ((I.soulProg -= t),
        I.pendingPicks++,
        (t = q.soulsToPick(I.picks + I.pendingPicks)));
  }
  function Vn() {
    if (L.level - L.startLevel >= q.heroMaxLevelsPerRound) return;
    L.level++;
    let e = L.hp / L.maxHp;
    ((L.maxHp = L.baseHp * (1 + q.heroLevelHpGain * (L.level - L.startLevel))),
      (L.hp = L.maxHp * e),
      (L.ring = 1),
      rn(),
      jn(L.x, L.y - 44, `He leveled up! Lv ${L.level}`, `lvl`),
      (I.hitStop = Math.max(I.hitStop, 0.08)));
  }
  function Hn() {
    let e = (L.x / m) | 0,
      t = (L.y / m) | 0,
      n = 0,
      r = 0,
      i = 0;
    for (let a = -6; a <= 6; a++)
      for (let o = -6; o <= 6; o++) {
        let s = e + o,
          c = t + a;
        if (s < 0 || c < 0 || s >= h || c >= g) continue;
        let l = _[c * h + s];
        if (!l) continue;
        let u = l / (1 + o * o + a * a);
        ((r -= o * u),
          (i -= a * u),
          Math.abs(o) <= 3 && Math.abs(a) <= 3 && (n += l));
      }
    if (L.state === `escape` || L.state === `enter`) return;
    let a = -1,
      o = q.heroLootRadius;
    if (n < 25 && (I.round !== 0 || I.stats.heroSnaps !== 0)) {
      for (let e = 0; e < F; e++)
        if (P[e] === 0) {
          let t = Math.hypot(M[e] - L.x, N[e] - L.y);
          t < o && ((o = t), (a = e));
        }
    }
    let c, u;
    if (a >= 0) ((c = M[a] - L.x), (u = N[a] - L.y));
    else {
      ((L.wx += (Math.random() - 0.5) * 0.6),
        (L.wy += (Math.random() - 0.5) * 0.6),
        (L.wx *= 0.95),
        (L.wy *= 0.95),
        (c = r * 0.08 + L.wx),
        (u = i * 0.08 + L.wy));
      let e = s / 2,
        t = (l + f) / 2 - 30;
      ((c += (e - L.x) * 0.004), (u += (t - L.y) * 0.004));
    }
    let d = Math.hypot(c, u) || 1;
    if (
      ((L.gx = c / d),
      (L.gy = u / d),
      L.state === `walk` &&
        H &&
        L.dashCd <= 0 &&
        V > q.dashMinTrail &&
        I.round > 0)
    ) {
      let e = 0;
      for (let t = 1; t < z.length; t++) {
        let n =
          Math.atan2(B[t] - L.y, z[t] - L.x) -
          Math.atan2(B[t - 1] - L.y, z[t - 1] - L.x);
        (n > Math.PI && (n -= 2 * Math.PI),
          n < -Math.PI && (n += 2 * Math.PI),
          (e += n));
      }
      if (Math.abs(e) > q.dashWindAngle) {
        let e = 0,
          t = 1e9,
          n = Math.max(2, Math.floor(z.length * 0.7));
        for (let r = 0; r < n; r++) {
          let n = Math.hypot(z[r] - L.x, B[r] - L.y);
          n < t && ((t = n), (e = r));
        }
        let r = z[e] - L.x,
          i = B[e] - L.y,
          a = Math.hypot(r, i) || 1;
        ((L.dx = r / a),
          (L.dy = i / a),
          (L.state = `windup`),
          (L.stT = q.dashWindup),
          nn());
      }
    }
  }
  function Un(e) {
    if (L.state === `dead` || L.state === `gone`) return;
    ((L.thinkT -= e),
      L.thinkT <= 0 && ((L.thinkT = 0.1), Hn()),
      (L.dashCd -= e),
      (L.flash = Math.max(0, L.flash - e * 4)),
      (L.squash = Math.max(0, L.squash - e * 3)),
      (L.ring = Math.max(0, L.ring - e * 1.5)));
    let t = q.heroSpeed + q.heroSpeedPerLevel * L.level,
      r = L.x,
      i = L.y;
    if (L.state === `enter`)
      ((L.y += t * 1.5 * e), L.y > l + 110 && (L.state = `walk`));
    else if (L.state === `windup`)
      ((L.stT -= e),
        (L.flash = 0.6 + 0.4 * Math.sin(I.t * 40)),
        H
          ? L.stT <= 0 && ((L.state = `dash`), (L.stT = q.dashTime))
          : ((L.state = `walk`), (L.dashCd = 1)));
    else if (L.state === `dash`) {
      ((L.x += L.dx * q.dashSpeed * e),
        (L.y += L.dy * q.dashSpeed * e),
        (L.stT -= e));
      for (let e = 0; e < 2; e++)
        bt(
          L.x,
          L.y,
          -L.dx * 80 + (Math.random() - 0.5) * 60,
          -L.dy * 80 + (Math.random() - 0.5) * 60,
          0.3,
          0.9,
          16731486,
        );
      if (H && z.length > 2) {
        for (let e = 1; e < z.length; e++)
          if (Ft(r, i, L.x, L.y, z[e - 1], B[e - 1], z[e], B[e]) >= 0) {
            Bt(L.x, L.y);
            break;
          }
      }
      L.stT <= 0 && ((L.state = `walk`), (L.dashCd = q.dashCooldown[I.round]));
    } else if (L.state === `escape`) {
      let n = s / 2,
        r = l - 10,
        i = n - L.x,
        a = r - L.y,
        o = Math.hypot(i, a);
      if (o < 14) {
        Wn();
        return;
      }
      ((L.vx = (i / o) * t * q.escapeSpeedMul),
        (L.vy = (a / o) * t * q.escapeSpeedMul),
        (L.x += L.vx * e),
        (L.y += L.vy * e));
    } else
      ((L.vx += (L.gx * t - L.vx) * Math.min(1, e * 4)),
        (L.vy += (L.gy * t - L.vy) * Math.min(1, e * 4)),
        (L.x += L.vx * e),
        (L.y += L.vy * e));
    if (
      (L.state !== `escape` &&
        L.state !== `enter` &&
        ((L.x = n(L.x, 26, s - 26)), (L.y = n(L.y, l + 30, f - 50))),
      L.hp < L.maxHp * 0.3 &&
        L.hp > 0 &&
        L.potions > 0 &&
        (L.potions--,
        (L.hp = Math.min(L.maxHp, L.hp + L.maxHp * 0.5)),
        jn(L.x, L.y - 40, `Potion! +50% HP`, `pot`)),
      (L.whirlT -= e),
      L.whirlT <= 0 && L.state !== `enter`)
    ) {
      ((L.whirlT = q.heroWhirlEvery), (L.whirlFx = 1));
      let e = q.heroWhirlRadius + L.level * 1.5,
        t = e * e,
        n = 0;
      for (let e = 0; e < j; e++) {
        if (k[e]) continue;
        let r = E[e] - L.x,
          i = D[e] - L.y;
        r * r + i * i < t &&
          (Math.random() < Math.min(1, q.gemDropChance * wn()) &&
            xt(E[e], D[e]),
          n < 40 && vt(E[e], D[e], 0.8),
          _t(e),
          e--,
          n++);
      }
      n && on();
    }
    let a = q.heroMagnet(L.level);
    if (I.round !== 0 || I.stats.heroSnaps !== 0)
      for (let e = 0; e < F; e++)
        P[e] === 0 &&
          Math.abs(M[e] - L.x) < a &&
          Math.abs(N[e] - L.y) < a &&
          ((P[e] = 2), (He[e] = 0), (We[e] = M[e]), (Ge[e] = N[e]));
  }
  function Wn() {
    crown.hidden = true;
    (En.push({
      run: I.stats.restarts,
      round: I.round,
      win: !1,
      t: +I.roundT.toFixed(1),
      lv: L.level,
    }),
      (L.state = `gone`),
      I.hearts--,
      I.stats.escaped++,
      un(),
      (R.shake = 12),
      Mn(
        `HE GOT AWAY!`,
        I.hearts > 0 ? `−1 ♥  (${I.hearts} left)` : `No hearts left`,
        1500,
      ),
      (I.phase = `between`),
      (I.phaseT = 0));
  }
  // The crown stays put so the player can lure the knight back into a loop.
  function placeCrown() {
    const dir = L.x > s / 2 ? -1 : 1;
    crownX = n(L.x + dir * Math.min(112, s * 0.26), 35, s - 35);
    crownY = n(L.y + (L.y > (l + f) / 2 ? -46 : 46), l + 20, f - 20);
    crown.style.left = crownX + "px";
    crown.style.top = crownY + "px";
    crown.hidden = false;
    crownWait = 6;
  }
  function royalAttack(dt) {
    if (I.phase !== "play" || L.state === "enter") return;
    crownWait -= dt;
    // Move an unclaimed crown back into reach between strokes.
    if (!L.shield && crownWait <= 0 && (crown.hidden || !H)) placeCrown();
    if (I.round !== 4 || L.state === "escape") return;
    blast -= dt;
    if (blast > 0) return;
    blast = 7;
    I.combo = -1;
    I.comboT = 0;
    for (let idx = j - 1; idx >= 0; idx--) {
      if (!k[idx] && Math.hypot(E[idx] - L.x, D[idx] - L.y) < 150) {
        vt(E[idx], D[idx], 0.7, 0xff3855);
        _t(idx);
      }
    }
    Z.push({ x: L.x, y: L.y, r: 20, max: 150, t: 0, col: 0xff3855 });
    jn(L.x, L.y - 45, "Shockwave!", "snapped");
  }
  function Gn(e) {
    crown.hidden = true;
    crownWait = e === 0 ? 0.6 : 2;
    blast = 6;
    if (e === 0) I.crowns = 0;
    a("foe").textContent = names[e];
    Ce.scale.set(e === 4 ? 1.28 : 1);

    ((I.round = e),
      (I.phase = `play`),
      (I.timeLeft = q.roundSeconds[e]),
      (I.roundT = 0),
      (I.pileOn = !1),
      (I.phaseT = 0),
      ht(q.pitsPerRound[e]),
      (L.level = q.heroStartLevel(e)),
      (L.xp = 0),
      (L.hpScale = q.heroHpScale[e]),
      (L.startLevel = L.level),
      (L.baseHp = q.heroHp(L.level) * L.hpScale),
      (L.maxHp = L.hp = L.baseHp),
      (L.potions = e === 0 ? 0 : q.heroPotions),
      (L.shield = e === q.eliteShieldRound ? q.eliteShield : 0),
      we(),
      (L.dashCd = e === 0 ? 99 : 3),
      (L.whirlT = 0.8),
      (L.vx = L.vy = 0),
      (L.wx = L.wy = 0),
      (pt.length = 0));
    for (let e = 0; e < j; e++)
      if (k[e] === 2) {
        k[e] = 0;
        let t = Math.random() * 6.283,
          n = 100 + Math.random() * 300;
        ((Ee[e] = Math.cos(t) * n), (O[e] = Math.sin(t) * n));
      }
    if (e === 0) {
      ((L.x = s / 2), (L.y = l + (f - l) * 0.42), (L.state = `walk`));
      for (let e = 0; e < q.round1Prespawn; e++) {
        let e = Math.random() * 6.283,
          t = 110 + Math.random() * 120;
        gt(
          L.x + Math.cos(e) * t,
          n(L.y + Math.sin(e) * t * 1.2, l, c - 30),
          0,
          0,
        );
      }
      I.ghost = !0;
    } else
      ((L.x = s / 2),
        (L.y = l - 20),
        (L.state = `enter`),
        Mn(
          `ROUND ${e + 1}`,
          e === q.eliteShieldRound
            ? `The king’s shield takes two snaps`
            : `${names[e]} · Level ${L.level}`,
          1500,
        ),
        hn());
  }
  function Kn() {
    I.hearts <= 0 || I.round >= q.rounds - 1 ? qn() : Gn(I.round + 1);
  }
  function qn() {
    if (I.phase === "end") return;
    crown.hidden = true;
    ((I.phase = `end`),
      (H = !1),
      (At = -1),
      Zt(),
      $n(),
      (I.pendingPicks = 0),
      Sn(0.5));
    let e = I.stats,
      t = e.crushed >= q.rounds,
      n = { snap: 0, crushed: 0 };
    try {
      n = JSON.parse(localStorage.getItem(`horde_best`) || ``) || n;
    } catch {}
    n.crowns = Math.max(n.crowns || 0, I.crowns);
    window.finishHunt(t);
    let r = n.snap || 0,
      i = e.biggest > r && e.biggest > 0;
    ((n.snap = Math.max(r, Math.round(e.biggest))),
      (n.crushed = Math.max(n.crushed || 0, e.crushed)));
    let s = lt(),
      c = s + Math.round(I.soulsTotal);
    try {
      (localStorage.setItem(`horde_best`, JSON.stringify(n)),
        localStorage.setItem(`horde_life`, String(c)));
    } catch {}
    let l = q.unlocks.filter((e) => s < e.souls && c >= e.souls),
      u = q.unlocks.find((e) => c < e.souls),
      d = (e) => {
        let t = ct.find((t) => t.id === e);
        return `${t.icon} ${t.name}`;
      },
      f = ``;
    if (
      (l.length &&
        (f += `<div class="unl">🔓 Unlocked: ${l.map((e) => d(e.id)).join(`, `)}!</div>`),
      u)
    ) {
      let e = c / u.souls;
      f += `<div class="next">${e >= 0.6 ? `Almost unlocked` : `Next unlock`}: ${d(u.id)}</div><div class="nbar"><i style="width:${Math.round(e * 100)}%"></i></div><div class="nsub">${o(c)} / ${o(u.souls)} souls</div>`;
    } else
      f += `<div class="next">${t ? `Next goal: a snap bigger than ${o(n.snap)}` : `Next goal: crush all ${q.rounds} knights`}</div>`;
    let p = a(`end`);
    ((p.innerHTML = `<div class="lead">${brood.name} · Biggest snap</div>
   <div class="bigsnap">${o(e.biggest)}</div>
   <div class="nb">${i ? `⭐ NEW BEST` : `Best: ${o(n.snap)}`}</div>
   <div class="sub">${t ? `You crushed ALL 5 knights!` : `You crushed ${e.crushed} of ${q.rounds} knights`}</div>
   <div class="mini"><span>×${q.comboMults[Math.max(0, e.bestCombo)]} best combo</span><span>${o(I.soulsTotal)} souls</span><span>${I.crowns} ${I.crowns === 1 ? "crown" : "crowns"}</span></div>
   ${f}
   <button id="again">Play again</button><a class="minor" href="./">Main menu</a>`),
      p.classList.add(`on`),
      document.body.classList.add(`ending`),
      mn(t),
      a(`again`).addEventListener(
        `click`,
        (e) => {
          (e.preventDefault(), e.stopPropagation(), Gt(), dn(), Jn());
        },
        { once: !0 },
      ));
    let m = p.querySelector(`.bigsnap`),
      h = performance.now(),
      g = e.biggest,
      _ = 0,
      v = () => {
        let e = Math.min(1, (performance.now() - h) / 900);
        ((m.textContent = o(g * (1 - (1 - e) ** 3))),
          e < 1 && (_++ % 3 == 0 && $t(_ / 3), requestAnimationFrame(v)));
      };
    requestAnimationFrame(v);
  }
  function Jn() {
    Fn.length = 0;
    K = null;
    Tt = true;
    z.length = B.length = V = 0;
    a("fx").replaceChildren();
    a("banner").classList.remove("on");
    ft.length = 0;
    L.whirlFx = L.ring = L.squash = L.flash = L.thinkT = 0;
    H = false;
    At = -1;

    (a(`end`).classList.remove(`on`),
      document.body.classList.remove(`ending`),
      (j = 0),
      (F = 0),
      (pt.length = 0),
      (Z.length = 0));
    for (let e = 0; e < qe; e++) ((Xe[e].alpha = 0), (Ye[e] = 0));
    yt = !0;
    let e = I.stats.restarts + 1;
    (Object.assign(I, {
      round: 0,
      hearts: 3,
      souls: 0,
      soulsTotal: 0,
      soulProg: 0,
      picks: 0,
      pendingPicks: 0,
      combo: -1,
      comboT: 0,
      chimeStep: 0,
      t: 0,
      timeScale: 1,
      hitStop: 0,
      slowT: 0,
      ghost: !0,
      idleT: 0,
      pileOn: !1,
    }),
      (I.muts = { fig8: 0, echo: 0, leash: 0, quick: 0, tide: 0, hive: 0 }),
      (I.stats = {
        snaps: 0,
        heroSnaps: 0,
        biggest: 0,
        bestCombo: 0,
        crushed: 0,
        escaped: 0,
        engulfed: 0,
        firstSnapAt: -1,
        breaks: 0,
        restarts: e,
        fizzles: 0,
        fizzStam: 0,
      }),
      (I.startedAt = performance.now()),
      (Tn = []),
      (G = 1),
      Sn(1),
      (I.ghostEight = 0),
      (I.ghostEightT = 0),
      a(`logo`).classList.add(`off`),
      Gn(0),
      er());
  }
  var Yn = [],
    Xn = -1;
  function Zn() {
    let e = ct.filter((e) => I.muts[e.id] < 3 && ut(e.id));
    if (!e.length) {
      I.pendingPicks = 0;
      return;
    }
    let t = e.slice().sort(() => Math.random() - 0.5);
    (I.picks === 0 &&
      (t = [
        ...t.filter((e) => e.id === `fig8` || e.id === `echo`),
        ...t.filter((e) => e.id !== `fig8` && e.id !== `echo`),
      ]),
      (Yn = t.slice(0, 3).map((e) => e.id)),
      (Xn = -1),
      (I.cardsOpen = !0),
      fn(),
      H &&
        ((H = !1), (At = -1), Zt(), (z.length = 0), (B.length = 0), (V = 0)));
    let n = a(`cards`);
    ((n.innerHTML =
      `<h3>Choose a mutation</h3><div class="strip">` +
      Yn.map((e, t) => {
        let n = ct.find((t) => t.id === e),
          r = I.muts[e];
        return `<button class="card" data-i="${t}" style="animation-delay:${t * 60}ms"><div class="lv">${r ? `Lv ${r + 1}` : `NEW`}</div><div class="ic">${n.icon}</div><div class="nm">${n.name}</div><div class="ds">${n.desc[r]}</div><div class="go">Confirm ✓</div></button>`;
      }).join(``) +
      `</div>`),
      n.classList.add(`on`),
      n.querySelectorAll(`.card`).forEach((e) =>
        e.addEventListener(`click`, (t) => {
          (t.stopPropagation(), t.preventDefault(), Gt());
          let r = +e.dataset.i;
          Xn === r
            ? Qn(r)
            : ((Xn = r),
              dn(),
              n
                .querySelectorAll(`.card`)
                .forEach((e, t) => e.classList.toggle(`sel`, t === r)));
        }),
      ));
  }
  function Qn(e) {
    if (!I.cardsOpen || !Yn[e]) return;
    let t = Yn[e];
    (I.muts[t]++,
      I.picks++,
      I.pendingPicks--,
      pn(),
      t === `fig8` && I.muts.fig8 === 1 && (I.ghostEight = 1),
      $n(),
      er(),
      jn(s / 2, c * 0.55, `${ct.find((e) => e.id === t).name}!`, `lvl`));
  }
  function $n() {
    ((I.cardsOpen = !1),
      a(`cards`).classList.remove(`on`),
      (a(`cards`).innerHTML = ``));
  }
  function er() {
    a(`mutIcons`).innerHTML = ct
      .filter((e) => I.muts[e.id])
      .map((e) => `<span>${e.icon} ${I.muts[e.id]}</span>`)
      .join(``);
  }
  function tr() {
    I.paused ||
      I.phase === `end` ||
      ((I.paused = !0),
      a(`pause`).classList.add(`on`),
      Zt(),
      Kt(),
      (H = !1),
      (At = -1),
      (z.length = 0),
      (B.length = 0),
      (V = 0));
  }
  function nr() {
    ((I.paused = !1), a(`pause`).classList.remove(`on`), Gt());
  }
  (document.addEventListener(`visibilitychange`, () => {
    document.hidden && tr();
  }),
    (a("resume").onclick = nr));
  a("stop").onclick = tr;
  document.querySelector(".quit").onclick = () => {
    nr();
    qn();
  };
  addEventListener("keydown", (event) => {
    if (event.repeat || I.phase === "end") return;
    if (event.key === "Escape" || event.key.toLowerCase() === "p")
      I.paused ? nr() : tr();
    if (!I.paused && I.cardsOpen && ["1", "2", "3"].includes(event.key))
      Qn(Number(event.key) - 1);
  });
  function rr(e) {
    royalAttack(e);
    if (
      ((I.t += e),
      (I.roundT += e),
      I.phase === `play`
        ? ((I.timeLeft -= e),
          I.timeLeft <= 0 &&
            L.state !== `escape` &&
            L.state !== `dead` &&
            L.state !== `gone` &&
            ((L.state = `escape`),
            (I.timeLeft = 0),
            Mn(`TIME'S UP!`, `Snap him before he reaches the exit!`, 1300)))
        : (I.phaseT += e),
      I.comboT > 0 &&
        ((I.comboT -= e), I.comboT <= 0 && ((I.combo = -1), (I.chimeStep = 0))),
      H || (G = Math.min(1, G + e / q.staminaRefill)),
      I.phase === `play` || I.phase === `between`)
    ) {
      let t = q.spawnPerPitPerSec[I.round];
      for (let n of ft) {
        ((n.acc += t * e), (n.pulse = Math.max(0, n.pulse - e * 4)));
        let r = 0;
        for (; n.acc >= 1;)
          (--n.acc,
            gt(
              n.x + (Math.random() - 0.5) * 22,
              n.y - 4,
              (Math.random() - 0.5) * 160,
              -60 - Math.random() * 160,
            ) >= 0 && r++);
        r && ((n.pulse = 1), Math.random() < 0.05 && sn());
      }
    }
    (Tt && ++Et % 2 == 0 && (_n(), (Tt = !1)), ir(e), Un(e), or(e));
    for (let t = pt.length - 1; t >= 0; t--)
      if (((pt[t].t -= e), pt[t].t <= 0)) {
        let e = pt.splice(t, 1)[0];
        On(e.poly, e.power, !0, !1);
      }
    (I.phase === `dying` &&
      I.phaseT > 1.6 &&
      ((I.phase = `between`), (I.phaseT = 0), (L.state = `gone`)),
      I.phase === `between` &&
        I.phaseT > 1.2 &&
        !I.cardsOpen &&
        I.pendingPicks === 0 &&
        Kn(),
      (I.idleT += e),
      !H &&
        I.phase === `play` &&
        I.idleT > 6 &&
        L.state === `walk` &&
        (I.ghost = !0));
  }
  function ir(e) {
    _.fill(0);
    for (let e = 0; e < j; e++) _[Ct(E[e], D[e])]++;
    let t = H && z.length > 1,
      n = I.pileOn,
      r = L.x,
      i = L.y,
      a = I.t,
      o = Math.min(1, e * 5),
      u = L.state === `gone` || L.state === `enter`,
      d = (l + f) / 2;
    for (let f = 0; f < j; f++) {
      if (((Pe[f] += e), k[f] === 1)) {
        De[f] += e;
        let t = Math.min(1, De[f] / Oe[f]),
          n = t * t * t;
        if (
          ((E[f] = ke[f] + (je[f] - ke[f]) * n),
          (D[f] = Ae[f] + (Me[f] - Ae[f]) * n),
          A[f] !== 16774848 && ((A[f] = 16774848), (Ie[f].tint = 16774848)),
          t >= 1)
        ) {
          if (
            (f & 7 ||
              bt(
                E[f],
                D[f],
                (Math.random() - 0.5) * 200,
                (Math.random() - 0.5) * 200,
                0.3,
                0.7,
                13172602,
              ),
            Math.random() < q.snapSpend)
          )
            (f & 1 || vt(E[f], D[f], 1), _t(f), f--);
          else {
            k[f] = 0;
            let e = Math.random() * 6.283,
              t = 120 + Math.random() * 260;
            ((Ee[f] = Math.cos(e) * t), (O[f] = Math.sin(e) * t));
          }
        }
        continue;
      }
      if (k[f] === 2) {
        De[f] += e;
        let t = Math.min(1, De[f] / Oe[f]),
          n = 1 - (1 - t) * (1 - t);
        ((E[f] = ke[f] + (je[f] - ke[f]) * n),
          (D[f] = Ae[f] + (Me[f] - Ae[f]) * n - Math.sin(t * Math.PI) * 40));
        continue;
      }
      let p = E[f],
        m = D[f],
        v = Ct(p, m),
        b = 0,
        x = 0,
        ne = Fe[f];
      if (t && y[v] < 32e3) {
        if (y[v] <= 1) {
          let e = Ne[f] + a * 3;
          ((b = Math.cos(e) * 30), (x = Math.sin(e) * 30));
        } else ((ne *= 1.35), (b = ee[v] * ne), (x = te[v] * ne));
      } else {
        let e, t;
        if (u && !n)
          ((e = s / 2 + Math.cos(Ne[f]) * s * 0.35),
            (t = d + Math.sin(Ne[f]) * 160));
        else {
          let o = Ne[f] + a * 0.25 * (f & 1 ? 1 : -1),
            s = n ? 0 : 64 + (f % 13) * 11;
          ((e = r + Math.cos(o) * s), (t = i + Math.sin(o) * s));
        }
        let o = e - p,
          c = t - m,
          l = Math.sqrt(o * o + c * c) + 0.001,
          h = ne * Math.min(1, l / 40) * (n ? 2 : 0.8);
        ((b = (o / l) * h), (x = (c / l) * h));
      }
      let re = v % h,
        ie = (v / h) | 0;
      if (_[v] > 2) {
        let e = re > 0 ? _[v - 1] : 50,
          t = re < h - 1 ? _[v + 1] : 50,
          n = ie > 0 ? _[v - h] : 50,
          r = ie < g - 1 ? _[v + h] : 50;
        ((b += (e - t) * 9), (x += (n - r) * 9));
      }
      ((Ee[f] += (b - Ee[f]) * o), (O[f] += (x - O[f]) * o));
      let ae = p + Ee[f] * e,
        oe = m + O[f] * e;
      (ae < 6 ? (ae = 6) : ae > s - 6 && (ae = s - 6),
        oe < l - 40 ? (oe = l - 40) : oe > c - 10 && (oe = c - 10),
        (E[f] = ae),
        (D[f] = oe));
    }
  }
  var ar = [s / 2, 100];
  function or(e) {
    for (let t = 0; t < F; t++)
      if (P[t] === 0)
        ((M[t] += Be[t] * e),
          (N[t] += Ve[t] * e),
          (Be[t] *= 1 - Math.min(1, e * 4)),
          (Ve[t] *= 1 - Math.min(1, e * 4)),
          (M[t] = n(M[t], 8, s - 8)),
          (N[t] = n(N[t], l, c - 20)));
      else if (P[t] === 1) {
        if (Ue[t] > 0) {
          Ue[t] -= e;
          continue;
        }
        He[t] += e * 2.6;
        let n = Math.min(1, He[t]),
          r = n * n;
        ((M[t] = We[t] + (ar[0] - We[t]) * r),
          (N[t] = Ge[t] + (ar[1] - Ge[t]) * r - Math.sin(n * Math.PI) * 60),
          t & 1 || bt(M[t], N[t], 0, 0, 0.25, 0.5, 4122367),
          n >= 1 && (zn(q.gemValue), en(I.chimeStep++), St(t), t--));
      } else {
        He[t] += e * 5;
        let n = Math.min(1, He[t]);
        ((M[t] = We[t] + (L.x - We[t]) * n),
          (N[t] = Ge[t] + (L.y - Ge[t]) * n),
          n >= 1 &&
            (St(t),
            t--,
            L.state !== `dead` &&
              L.state !== `gone` &&
              ((L.xp += q.gemValue),
              L.xp >= q.heroXpToNext(L.level) &&
                ((L.xp -= q.heroXpToNext(L.level)), Vn()))));
      }
  }
  var sr = [16777215, 16769101, 16751407, 16738877, 16731486];
  function cr(e) {
    st(ge, Ie, j);
    let t = I.realT,
      r = 0.42 - 0.13 * n((j - 800) / 4e3, 0, 1);
    for (let e = 0; e < j; e++) {
      let n = Ie[e];
      ((n.x = E[e]), (n.y = D[e]));
      let i = Pe[e],
        a = r;
      if (i < 0.3) {
        let e = i / 0.3;
        a *= e < 0.6 ? (e / 0.6) * 1.25 : 1.25 - ((e - 0.6) / 0.4) * 0.25;
      }
      if (k[e] === 1) {
        let t = De[e] / Oe[e];
        ((n.scaleX = a * (1 - 0.3 * t)), (n.scaleY = a * (1 + 0.5 * t)));
      } else {
        let r = Math.sin(Ne[e] + t * 7) * 0.09;
        ((n.scaleX = a * (1 + r)),
          (n.scaleY = a * (1 - r)),
          A[e] && ((A[e] = 0), (n.tint = 16777215)));
      }
    }
    let i = Math.max(3, Math.ceil(j / 1200)),
      a = Math.floor(j / i);
    st(me, Le, a);
    for (let e = 0; e < a; e++) {
      let t = e * i,
        n = Le[e];
      ((n.x = E[t]), (n.y = D[t] + 4));
    }
    st(he, Ke, F);
    for (let e = 0; e < F; e++) {
      let n = Ke[e];
      ((n.x = M[e]), (n.y = N[e]));
      let r = 0.82 + 0.14 * Math.sin(t * 6 + e);
      ((n.scaleX = r), (n.scaleY = r));
    }
    for (let t = 0; t < qe; t++)
      Ye[t] > 0 &&
        ((Ye[t] -= e / 40), (Xe[t].alpha = Math.max(0, Ye[t]) * 0.45));
    yt &&= (pe.update(), !1);
    for (let t = 0; t < Ze; t++) {
      let n = ot[t];
      if (rt[t] > 0) {
        ((rt[t] -= e),
          ($e[t] += tt[t] * e),
          (et[t] += nt[t] * e),
          (tt[t] *= 0.94),
          (nt[t] *= 0.94),
          (n.x = $e[t]),
          (n.y = et[t]));
        let r = Math.max(0, rt[t] / it[t]);
        ((n.alpha = r), (n.scaleX = n.scaleY = at[t] * (0.5 + r)));
      } else n.alpha && ((n.alpha = 0), (n.x = -999));
    }
    fe.clear();
    for (let e of ft) {
      let t = 1 + e.pulse * 0.15;
      (fe.ellipse(e.x, e.y + 6, 32 * t, 13 * t).fill({ color: 722452 }),
        fe
          .ellipse(e.x, e.y + 6, 32 * t, 13 * t)
          .stroke({ width: 4, color: 0x67d8b4 }),
        fe
          .ellipse(e.x, e.y + 8, 24 * t, 9 * t)
          .fill({ color: 0x99ff30, alpha: 0.25 + e.pulse * 0.35 }));
    }
    let o = L.state !== `dead` && L.state !== `gone`;
    ((Se.visible =
      L.state !== `gone` && !(L.state === `dead` && I.phaseT > 0.5)),
      (Se.x = L.x),
      (Se.y = L.y));
    let c = L.squash * Math.sin(t * 30) * 0.25;
    if (
      (Se.scale.set(1 + c, 1 - c),
      (Ce.tint = L.flash > 0.5 ? 16751515 : 16777215),
      (w.visible = L.shield > 0),
      (w.alpha = 0.7 + 0.3 * Math.sin(t * 5)),
      be.clear(),
      I.round === 4 &&
        o &&
        blast <= 1.8 &&
        L.state !== "escape" &&
        be
          .circle(L.x, L.y, 150)
          .fill({ color: 0xff2035, alpha: 0.15 })
          .stroke({ width: 3, color: 0xff4767 })
          .circle(L.x, L.y, 150 * (1 - blast / 1.8))
          .stroke({ width: 4, color: 0xffcd82 }),
      o)
    ) {
      if (
        (L.whirlFx > 0 &&
          (be
            .circle(L.x, L.y, q.heroWhirlRadius + L.level * 1.5)
            .stroke({ width: 3, color: 16777215, alpha: L.whirlFx * 0.5 }),
          (L.whirlFx = Math.max(0, L.whirlFx - e * 4))),
        L.ring > 0 &&
          be
            .circle(L.x, L.y, 30 + (1 - L.ring) * 50)
            .stroke({ width: 4, color: 16766826, alpha: L.ring }),
        L.state === `windup` || L.state === `dash`)
      ) {
        let e = L.x + L.dx * 90,
          t = L.y + L.dy * 90,
          n = -L.dy,
          r = L.dx;
        (be
          .moveTo(L.x + L.dx * 24, L.y + L.dy * 24)
          .lineTo(e, t)
          .stroke({ width: 8, color: 16731486, alpha: 0.8 }),
          be
            .poly([
              e + L.dx * 18,
              t + L.dy * 18,
              e + n * 14,
              t + r * 14,
              e - n * 14,
              t - r * 14,
            ])
            .fill({ color: 16731486 }));
      }
      if (L.state === `escape`) {
        let e = s / 2,
          n = l - 10,
          r = Math.hypot(e - L.x, n - L.y),
          i = Math.floor(r / 16);
        for (let r = 1; r < i; r++) {
          let a = r / i;
          be.circle(L.x + (e - L.x) * a, L.y + (n - L.y) * a, 3).fill({
            color: 16731486,
            alpha: 0.5 + 0.5 * Math.sin(t * 10 - r),
          });
        }
        be.roundRect(e - 34, n - 6, 68, 14, 7).fill({
          color: 16731486,
          alpha: 0.6 + 0.3 * Math.sin(t * 8),
        });
      }
      let r = n(L.hp / L.maxHp, 0, 1),
        i = r > 0.5 ? 8257386 : r > 0.25 ? 16760909 : 16731486;
      (be.circle(L.x, L.y, 25).stroke({ width: 5, color: 0, alpha: 0.45 }),
        r > 0 &&
          be
            .moveTo(L.x, L.y - 25)
            .arc(L.x, L.y, 25, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * r)
            .stroke({ width: 4, color: i, alpha: 0.95 }));
    }
    xe.clear();
    for (let t = Z.length - 1; t >= 0; t--) {
      let n = Z[t];
      if (((n.t += e * 2.6), n.t >= 1)) {
        Z.splice(t, 1);
        continue;
      }
      let r = 1 - (1 - n.t) ** 3;
      xe.circle(n.x, n.y, n.r + (n.max - n.r) * r).stroke({
        width: 10 * (1 - n.t) + 2,
        color: n.col,
        alpha: 1 - n.t,
      });
    }
    C.clear();
    let u = sr[Math.max(0, I.combo)];
    if (K && K.t > 0 && K.x.length > 1) {
      K.t -= e;
      let t = Math.max(0, K.t * 3);
      C.moveTo(K.x[0], K.y[0]);
      for (let e = 1; e < K.x.length; e++) C.lineTo(K.x[e], K.y[e]);
      C.stroke({
        width: 10 + (1 - t) * 10,
        color: K.color,
        alpha: t * 0.7,
        cap: `round`,
        join: `round`,
      });
    }
    if (((Dt = Math.max(0, Dt - e * 4)), H && z.length > 1)) {
      let e = z.length;
      C.moveTo(z[0], B[0]);
      for (let t = 1; t < e; t++) C.lineTo(z[t], B[t]);
      (C.stroke({
        width: 22,
        color: u,
        alpha: 0.18,
        cap: `round`,
        join: `round`,
      }),
        C.moveTo(z[0], B[0]));
      for (let t = 1; t < e; t++) C.lineTo(z[t], B[t]);
      C.stroke({
        width: 6,
        color: G <= 0 ? 16731486 : 16777215,
        alpha: 0.95,
        cap: `round`,
        join: `round`,
      });
      let n = z[0],
        r = B[0],
        i = z[e - 1],
        a = B[e - 1],
        o = Math.hypot(i - n, a - r);
      if (V > 80) {
        let e = Math.floor(o / 14),
          s = o < 120;
        for (let t = 1; t < e; t++)
          C.circle(
            n + ((i - n) * t) / e,
            r + ((a - r) * t) / e,
            s ? 3 : 2,
          ).fill({ color: 16777215, alpha: s ? 0.85 : 0.35 });
        C.circle(n, r, q.closeRadius * (0.55 + 0.1 * Math.sin(t * 10))).stroke({
          width: 3,
          color: u,
          alpha: s ? 0.95 : 0.5,
        });
      }
      (C.circle(U, W, 30).stroke({ width: 5, color: 0, alpha: 0.35 }),
        G > 0 &&
          C.moveTo(U, W - 30)
            .arc(U, W, 30, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * G)
            .stroke({
              width: 5,
              color: G < 0.25 ? 16731486 : 13172602,
              alpha: 0.95,
            }));
    } else !H && G < 1 && I.phase;
    if (
      (ve.clear(),
      I.ghostEight &&
        !H &&
        o &&
        I.phase === `play` &&
        !I.cardsOpen &&
        L.state === `walk`)
    ) {
      (I.ghostEightT === 0 && jn(L.x, L.y - 60, `Draw an 8!`, `lvl`),
        (I.ghostEightT += e));
      let t = Math.min(1, I.ghostEightT / 2.4),
        n = L.x - 82.8,
        r = L.y,
        i = (e) => {
          let t = e * Math.PI * 2,
            i = 1 + Math.sin(t) ** 2;
          return [
            n + (115 * Math.cos(t)) / i,
            r + ((115 * Math.sin(t) * Math.cos(t)) / i) * 1.3,
          ];
        },
        a = Math.floor(80 * t);
      for (let e = 0; e <= a; e++) {
        let [t, n] = i(e / 80);
        ve.circle(t, n, 3.5).fill({ color: 16769101, alpha: 0.8 });
      }
      let [o, s] = i(t);
      (ve.circle(o, s, 22).fill({ color: 16777215, alpha: 0.25 }),
        ve.circle(o, s, 13).fill({ color: 16777215, alpha: 0.85 }),
        t >= 1 && ((I.ghostEight = 0), (I.ghostEightT = 0)));
    } else if (
      I.ghost &&
      !H &&
      o &&
      I.phase === `play` &&
      !I.cardsOpen &&
      L.state === `walk`
    ) {
      let e = 2.2,
        n = (t % e) / e,
        r = Math.min(1, n / 0.75),
        i = Math.PI * 0.6,
        a = Math.floor(48 * r);
      for (let e = 0; e <= a; e++) {
        let t = i + (e / 48) * Math.PI * 2;
        ve.circle(
          L.x + Math.cos(t) * 78,
          L.y + Math.sin(t) * 78 * 1.1,
          3.5,
        ).fill({ color: 16777215, alpha: 0.7 });
      }
      let o = i + r * Math.PI * 2,
        s = L.x + Math.cos(o) * 78,
        c = L.y + Math.sin(o) * 78 * 1.1,
        l = n > 0.85 ? 1 - (n - 0.85) / 0.15 : 1;
      if (
        (ve.circle(s, c, 22).fill({ color: 16777215, alpha: 0.25 * l }),
        ve.circle(s, c, 13).fill({ color: 16777215, alpha: 0.85 * l }),
        n > 0.75)
      ) {
        let e = (n - 0.75) / 0.25;
        ve.circle(L.x, L.y, 30 + e * 60).stroke({
          width: 4,
          color: 16769101,
          alpha: 1 - e,
        });
      }
    }
    if (calm) R.kx = R.ky = R.shake = 0;
    ((R.shake = Math.max(0, R.shake - e * 30)),
      (R.kx *= 0.001 ** e),
      (R.ky *= 0.001 ** e),
      (ue.x = R.kx + (Math.random() - 0.5) * R.shake),
      (ue.y = R.ky + (Math.random() - 0.5) * R.shake));
  }
  var lr = 0;
  function ur() {
    lineMeter.value = G;
    a(`hRound`).textContent = `Round ${I.round + 1}/${q.rounds}`;
    let e = Math.max(0, Math.ceil(I.timeLeft)),
      t = a(`hTimer`);
    ((t.textContent = `${Math.floor(e / 60)}:${String(e % 60).padStart(2, `0`)}`),
      t.classList.toggle(`low`, I.phase === `play` && e <= 5),
      (a(`hHearts`).innerHTML = [0, 1, 2]
        .map((e) => `<span class="${e < I.hearts ? `` : `lost`}">♥</span>`)
        .join(``)),
      (a(`hHeroLv`).textContent = `Lv ${L.level}`),
      (a(`hHp`).style.width = `${n(L.hp / L.maxHp, 0, 1) * 100}%`),
      (a(`hShield`).textContent =
        L.shield > 0 && L.state !== `gone` ? `SHIELD · ${L.shield} LEFT` : ``),
      (a(`hPot`).textContent = `✚ ${L.potions}`));
    let r = q.soulsToPick(I.picks + I.pendingPicks);
    ((a(`hSouls`).style.width = `${n(I.soulProg / r, 0, 1) * 100}%`),
      (a(`hSoulsTxt`).textContent =
        `${Math.floor(I.soulProg)}/${Math.round(r)}`),
      (a(`hordeCount`).textContent = `Horde ${o(j)}`),
      a(`combo`).classList.toggle(`on`, I.combo > 0 && I.comboT > 0),
      I.combo > 0 &&
        ((a(`comboTxt`).textContent = `×${q.comboMults[I.combo]}`),
        (a(`comboBar`).style.width =
          `${n(I.comboT / (q.comboWindow + I.muts.quick), 0, 1) * 100}%`)),
      bn(I.combo > 0 && I.comboT > 0 ? I.combo : 0));
    let i = ``;
    (I.phase === `play`
      ? (i =
          L.state === `escape`
            ? `Quick! Circle him before he escapes`
            : L.state === `windup` || L.state === `dash`
              ? `He is dashing at your line!`
              : I.round === 4 && blast < 1.8
                ? "Loop the king to stop the shockwave!"
                : G < 0.16
                  ? "Lift to recharge your line"
                  : !crown.hidden && !L.shield
                    ? "Loop crown + knight for double damage!"
                    : I.stats.heroSnaps === 0
                      ? `Loop the knight and slimes together`
                      : L.shield > 0
                        ? `Snap him to break his shield`
                        : I.combo >= 0 && I.comboT > 0 && I.combo < 4
                          ? `Snap again fast for ×${q.comboMults[I.combo + 1]}!`
                          : F > 25 && I.round > 0
                            ? `Circle blue gems to steal souls`
                            : `Circle the knight to crush him`)
      : I.phase === `dying`
        ? (i = `Crushed!`)
        : I.phase === `between` &&
          (i =
            I.round >= q.rounds - 1 || I.hearts <= 0
              ? `Night over!`
              : `Next knight coming…`),
      i && Nn(i));
  }
  var dr = Math.max(1, +(e.get(`turbo`) || 1)),
    fr = [],
    pr = !1,
    mr = e.get(`bot`) === `human` ? hr() : null;
  function hr() {
    let t = [],
      n = 0,
      r = 0.8,
      i = 0,
      a = 0,
      o = 0,
      s = null,
      c = +(e.get(`runs`) || 1),
      l = (e) =>
        15 * (0.6 * Math.sin(e * 2 + s.p1) + 0.4 * Math.sin(e * 5 + s.p2));
    return (e) => {
      if (pr) return;
      for (
        n += e, t.push({ t: n, x: L.x, y: L.y });
        t.length > 2 && t[0].t < n - 1;
      )
        t.shift();
      if (I.phase === `end`) {
        if (((a += e), a > 1)) {
          if (
            ((a = 0),
            o++,
            fr.push({ ...I.stats, hearts: I.hearts, souls: I.soulsTotal }),
            o >= c)
          ) {
            pr = !0;
            return;
          }
          (Jn(), (r = 0.8));
        }
        return;
      }
      if (I.cardsOpen) {
        (H && Y(),
          (s = null),
          (i += e),
          i > 0.9 && ((i = 0), Qn(Math.floor(Math.random() * Yn.length))));
        return;
      }
      if (s) {
        s.t += e;
        let t = Math.min(1, s.t / s.D),
          n = s.a0 + s.dir * t * Math.PI * 2 * s.frac,
          i = s.R + l(n);
        (Jt(s.cx + Math.cos(n) * i, s.cy + Math.sin(n) * i * 1.05),
          (t >= 1 || !H) &&
            (H && Y(), (s = null), (r = 0.3 + Math.random() * 0.35)));
        return;
      }
      if (((r -= e), r > 0)) return;
      if (G < 0.55) {
        r = 0.1;
        return;
      }
      if (
        I.phase !== `play` ||
        L.state === `enter` ||
        L.state === `dead` ||
        L.state === `gone`
      ) {
        r = 0.15;
        return;
      }
      let u = 0.15 + Math.random() * 0.15,
        d = t[0];
      for (let e of t) e.t <= n - u && (d = e);
      let f = d.x + (Math.random() * 2 - 1) * 15,
        p = d.y + (Math.random() * 2 - 1) * 15;
      s = {
        t: 0,
        D: 0.7 + Math.random() * 0.3,
        R: 75 + Math.random() * 30,
        frac: 1.08 + Math.random() * 0.08,
        a0: Math.random() * 6.283,
        dir: Math.random() < 0.5 ? 1 : -1,
        p1: Math.random() * 6.283,
        p2: Math.random() * 6.283,
        cx: f,
        cy: p,
      };
      let m = s.a0,
        h = s.R + l(m);
      qt(99, f + Math.cos(m) * h, p + Math.sin(m) * h * 1.05) || (s = null);
    };
  }
  var gr = 0,
    _r = 0,
    vr = 0,
    yr = 60,
    br = 0,
    xr = 0,
    Sr = 0,
    Cr = 0,
    wr = { samples: [] };
  ((b.ticker.maxFPS = 60),
    b.ticker.add((e) => {
      let s = Math.min(0.05, e.deltaMS / 1e3);
      if (
        (_r++,
        (vr += e.deltaMS),
        vr >= 1e3 &&
          ((yr = (_r * 1e3) / vr),
          (_r = 0),
          (vr = 0),
          wr.samples.push({
            fps: +yr.toFixed(1),
            n: j,
            cap: r,
            sim: +br.toFixed(2),
            ren: +xr.toFixed(2),
          }),
          wr.samples.length > 600 && wr.samples.shift(),
          i &&
            !I.paused &&
            document.visibilityState === `visible` &&
            (yr < 48 && j > r * 0.8 ? Sr++ : (Sr = 0),
            Sr >= 3 &&
              r > q.capMin &&
              ((r = Math.max(q.capMin, Math.floor(r * 0.8))),
              (Sr = 0),
              (Cr = performance.now())),
            yr > 58 &&
              j > r * 0.95 &&
              r < q.capDefault &&
              performance.now() - Cr > 3e4 &&
              ((r = Math.min(q.capDefault, Math.floor(r * 1.15))),
              (Cr = performance.now())))),
        I.paused)
      )
        return;
      let c = a(`hSouls`).getBoundingClientRect();
      ar = [
        c.left +
          c.width *
            n(I.soulProg / q.soulsToPick(I.picks + I.pendingPicks), 0.05, 1),
        c.top + c.height / 2,
      ];
      let l = performance.now();
      if (dr > 1) for (let e = 0; e < dr; e++) Tr(1 / 60);
      else Tr(s);
      let u = performance.now();
      (dr > 1
        ? ((ue.visible = ++gr % 30 == 0), ue.visible && cr(1 / 60))
        : cr(s),
        (lr += s) > 0.08 && ((lr = 0), ur()));
      let d = performance.now();
      ((br = br * 0.9 + (u - l) * 0.1),
        (xr = xr * 0.9 + (d - u) * 0.1),
        t &&
          (a(`fps`).textContent =
            `${yr.toFixed(0)} fps  ${o(j)}/${o(Cn())}\nsim ${br.toFixed(1)}ms  js-render ${xr.toFixed(1)}ms`));
    }));
  function Tr(e) {
    if (((I.realT += e), Ln(e), mr && mr(e), I.phase !== `end`)) {
      let t = 1;
      (I.hitStop > 0
        ? ((I.hitStop -= e), (t = 0))
        : I.slowT > 0 && ((I.slowT -= e), (t = 0.3)),
        I.cardsOpen && (t *= q.pickSlowmo),
        (I.timeScale = t));
      let n = e * t;
      for (; n > 1e-6;) {
        let e = Math.min(n, 1 / 30);
        (rr(e), (n -= e));
      }
      if (I.phase === "between" && (I.hearts <= 0 || I.round === q.rounds - 1))
        I.pendingPicks = 0;
      (I.pendingPicks > 0 &&
        !I.cardsOpen &&
        (I.phase === `play` || I.phase === `between`) &&
        I.hitStop <= 0 &&
        !H &&
        Zn(),
        H && Xt(V / jt(), kt));
    }
  }
  ((window.__horde = {
    S: I,
    hero: L,
    B: q,
    perf: wr,
    get mn() {
      return j;
    },
    get gn() {
      return F;
    },
    get CAP() {
      return r;
    },
    set CAP(e) {
      r = e;
    },
    get drawing() {
      return H;
    },
    get trailLen() {
      return V;
    },
    get snapLog() {
      return Tn;
    },
    get stamina() {
      return G;
    },
    fill(e) {
      for (let t = 0; t < e; t++)
        gt(
          20 + Math.random() * (s - 40),
          l + Math.random() * (c - l - 40),
          0,
          0,
          !0,
        );
    },
    takeCard: (e) => Qn(e),
    get cardsOpen() {
      return I.cardsOpen;
    },
    get fps() {
      return yr;
    },
    get simMs() {
      return br;
    },
    get renderMs() {
      return xr;
    },
    dropGems(e, t, n) {
      for (let r = 0; r < n; r++)
        xt(e + (Math.random() - 0.5) * 40, t + (Math.random() - 0.5) * 40);
    },
    endRun: () => qn(),
    arena: () => ({ W: s, H: c, arenaTop: l, pitY: f }),
    app: b,
    outcomes: En,
    botRuns: fr,
    get botDone() {
      return pr;
    },
    startRound: (e) => Gn(e),
  }),
    window.beginHunt(),
    mt(),
    Gn(0),
    ur(),
    er());
}
