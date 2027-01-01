// Rangée qui devient un ruban sans fin quand tout ne tient pas (consoles, collections) : les éléments gardent leur place
// dans la page, seule leur position à l'écran tourne. Après le dernier, le premier arrive à la suite.
import { Focusable } from "@decky/ui";
import { FC, ReactNode, useEffect, useLayoutEffect, useRef } from "react";

export interface RibbonItem { id: string; el: (pad?: Record<string, unknown>) => ReactNode }
// Centre d'un élément, ramené dans le tour de ruban qui entoure le milieu de la zone.
export const wrapAround = (x: number, turn: number, mid: number): number => mid + ((((x - mid + turn / 2) % turn) + turn) % turn) - turn / 2;
// Déplacement du ruban pour voir en entier un élément (au milieu si « center »), avec une marge de chaque côté.
export const ribbonShift = (c: number, w: number, view: number, margin: number, center: boolean): number =>
  center ? c - view / 2 : c - w / 2 < margin ? c - w / 2 - margin : c + w / 2 > view - margin ? c + w / 2 - view + margin : 0;

// Couleur d'une collection : les six couleurs à la suite ; la dernière en change si elle touche la première de même couleur
// (les collections se suivent en boucle).
export const collTone = (i: number, n: number): number => (i > 0 && i === n - 1 && i % 6 === 0 ? 3 : i % 6);

export const Ribbon: FC<{ className: string; items: RibbonItem[]; active: string; center?: boolean; loop?: boolean; rest?: string; margin?: number; onMid?: (i: number) => void }> =
  ({ className, items, active, center = false, loop = false, rest, margin = 0, onMid }) => {
    const box = useRef<HTMLDivElement>(null);
    const st = useRef({ p: 0, on: false, tr: [] as number[] });
    const opt = useRef({ center, margin, onMid });
    opt.current = { center, margin, onMid };
    const measure = () => {
      const el = box.current!;
      const css = (x: Element) => el.ownerDocument.defaultView!.getComputedStyle(x);
      const cs = css(el), px = (v: string) => parseFloat(v) || 0, gap = px(cs.columnGap);
      // Largeurs exactes : arrondies au pixel, cinq cartes qui tiennent juste passaient pour trop larges.
      const kids = Array.from(el.children) as HTMLElement[], w = kids.map((k) => px(css(k).width));
      let turn = 0;
      const x = w.map((v) => { const at = turn; turn += v + gap; return at; });
      return { el, kids, w, x, turn, gap, view: px(cs.width) - px(cs.paddingLeft) - px(cs.paddingRight) };
    };
    type M = ReturnType<typeof measure>;
    // Pose le ruban en p. Un élément qui change de bout arrive de l'extérieur, sans traverser la zone.
    const place = (m: M, p: number, smooth: boolean) => {
      const s = st.current, d = p - s.p;
      let mid = 0, near = Infinity;
      m.kids.forEach((k, i) => {
        const c = m.x[i] + m.w[i] / 2, at = wrapAround(c - p, m.turn, m.view / 2), to = at - c, from = (s.tr[i] ?? to) - d;
        if (Math.abs(at - m.view / 2) < near) { near = Math.abs(at - m.view / 2); mid = i; }
        if (!smooth || Math.abs(to - from) > 1) {
          k.style.transition = "none";
          k.style.translate = `${(smooth ? to + d : to).toFixed(2)}px 0`;
          void k.offsetWidth;
          k.style.transition = "";
        }
        k.style.translate = `${to.toFixed(2)}px 0`;
        s.tr[i] = to;
      });
      s.p = p;
      opt.current.onMid?.(mid);
    };
    const reveal = (m: M, i: number, mid: boolean, smooth: boolean) => {
      if (i < 0) return;
      const c = wrapAround(m.x[i] + m.w[i] / 2 - st.current.p, m.turn, m.view / 2);
      const d = ribbonShift(c, m.w[i], m.view, opt.current.margin, mid);
      if (Math.abs(d) > 0.5 || !smooth) place(m, st.current.p + d, smooth);
    };
    const index = useRef(0);
    index.current = items.findIndex((x) => x.id === active);
    const sync = (smooth: boolean) => {
      if (!box.current) return;
      const m = measure(), s = st.current, was = s.on;
      s.on = m.turn - m.gap > m.view + 1;
      m.el.toggleAttribute("data-rb", s.on); // pas une classe : Steam les réécrit quand la sélection bouge
      if (!s.on) { m.kids.forEach((k) => { k.style.translate = ""; }); s.p = 0; s.tr = []; return; }
      if (!was) { s.p = -opt.current.margin; s.tr = []; }
      reveal(m, index.current, opt.current.center, smooth && was);
    };
    const ids = items.map((x) => x.id).join("|");
    const drawn = useRef("");
    useLayoutEffect(() => {
      if (drawn.current !== ids) { st.current.on = false; st.current.tr = []; } // autre liste : on repart du début
      sync(drawn.current === ids);
      drawn.current = ids;
    }, [ids, active]);
    useEffect(() => {
      const el = box.current;
      if (!el) return;
      const win = el.ownerDocument.defaultView as any;
      const ro = win?.ResizeObserver ? new win.ResizeObserver(() => sync(false)) : null;
      ro?.observe(el);
      const onFocus = (e: FocusEvent) => {
        if (!st.current.on) return;
        const m = measure();
        reveal(m, m.kids.findIndex((k) => k.contains(e.target as Node)), false, true);
      };
      el.addEventListener("focusin", onFocus);
      return () => { ro?.disconnect(); el.removeEventListener("focusin", onFocus); };
    }, []);
    const last = useRef(0);
    const onWheel = (e: any) => {
      const d = Math.abs(e.deltaY) > Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
      if (!d || !st.current.on) return;
      const m = measure();
      if (!center) { place(m, st.current.p + d, true); return; }
      if (Date.now() - last.current < 160) return; // grandes cartes : une à la fois
      last.current = Date.now();
      place(m, st.current.p + Math.sign(d) * (m.w[0] + m.gap), true);
    };
    // Aux deux bouts, la manette fait le tour. « rest » : si tout tient, le tour passe aussi par les boutons d'après dans la
    // rangée (tri, Vue Steam), sinon on ne pourrait plus les atteindre ; le dernier bouton ramène ici (voir ShelfBar).
    const goTo = (i: number) => () => {
      let to = box.current?.children[i] as HTMLElement | undefined;
      if (rest && !st.current.on) {
        if (!i) return false;
        to = [...(box.current?.closest(".kp-lb-bar")?.querySelectorAll<HTMLElement>(rest) ?? [])].pop() ?? to;
      }
      to?.focus({ preventScroll: true });
      return true;
    };
    const n = items.length;
    const pad = (i: number) => (!loop || n < 2 || (i > 0 && i < n - 1) ? undefined
      : { ...(i === 0 ? { onMoveLeft: goTo(n - 1) } : {}), ...(i === n - 1 ? { onMoveRight: goTo(0) } : {}) });
    return (
      <Focusable ref={box} className={`kp-rb ${className}`} flow-children="row" noFocusRing {...({ onWheel } as any)}>
        {items.map((x, i) => x.el(pad(i)))}
      </Focusable>
    );
  };
