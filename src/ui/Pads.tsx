// Choix de la manette (maquette AL) : quatre colonnes, la manette en dessin et ses boutons à leur vraie place.
// Ouverte depuis le menu Decky, même quand les pages de Kumo sont coupées : la fenêtre apporte donc ses propres styles.
import { Focusable, ModalRoot } from "@decky/ui";
import { FC, useEffect, useRef } from "react";
import { FONT_CSS } from "../fonts.generated";
import { t } from "../i18n";
import { GLYPH_CSS, GLYPH_STYLES, GlyphButton, GlyphStyle, KeyCap, setGlyphStyle, useGlyphStyle } from "./glyphs";
import { KIcon } from "./iconset";
import { padArt } from "./padart";
import { Press } from "./Pages";
import { openModal } from "./Safe";

const ART = Object.fromEntries(GLYPH_STYLES.map((g) => [g.data, padArt(g.data)])) as Record<GlyphStyle, string>;
const Keys: FC<{ s: GlyphStyle; list: GlyphButton[]; cls: string }> = ({ s, list, cls }) => (
  <span className={cls}>{list.map((b) => <KeyCap key={b} s={s} b={b} />)}</span>
);

const PadsModal: FC<{ onClose: () => void; closeModal?: () => void }> = ({ onClose, closeModal }) => {
  const close = () => { onClose(); closeModal?.(); };
  const now = useGlyphStyle();
  // On part toujours de la manette choisie (sinon Steam prend parfois la première carte).
  const row = useRef<HTMLSpanElement>(null);
  useEffect(() => { const id = setTimeout(() => row.current?.closest(".kp-pads")?.querySelector<HTMLElement>(".kp-pads-on")?.focus(), 120); return () => clearTimeout(id); }, []);
  return (
    <ModalRoot bAllowFullSize bHideCloseIcon onCancel={close} closeModal={close} modalClassName="kp-pads-modal">
      <style>{`${FONT_CSS}${GLYPH_CSS}${PADS_CSS}`}</style>
      <Focusable className="kp-pads" flow-children="column" noFocusRing>
        <div className="kp-pads-head">
          <span ref={row} className="kp-pads-ic">
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.400" strokeLinecap="round" strokeLinejoin="round"><rect x="2.500" y="7" width="19" height="11" rx="5.500" /><path d="M8 10.500v4M6 12.500h4M15.500 11.500h.01M17.800 13.800h.01" /></svg>
          </span>
          <b>{t("Quelle manette utilises-tu ?")}</b><span>{t("Kumo affichera ses boutons partout")}</span>
        </div>
        <Focusable className="kp-pads-row" flow-children="row" noFocusRing>
          {GLYPH_STYLES.map(({ data: s, label }) => (
            <Press key={s} className={`kp-pads-card kp-pads-${s}${s === now ? " kp-pads-on" : ""}`} role="radio" ariaChecked={s === now} autoFocus={s === now}
              label={label} okLabel={t("Choisir")} onPress={() => { setGlyphStyle(s); close(); }}>
              <span className="kp-pads-art"><span dangerouslySetInnerHTML={{ __html: ART[s] }} /></span>
              {s === now && <span className="kp-pads-ok"><KIcon n="coche" /></span>}
              <b>{label}</b>
              <span className="kp-pads-keys">
                <Keys s={s} cls="kp-pads-trig" list={["lt", "lb"]} />
                <Keys s={s} cls="kp-pads-dia" list={["top", "left", "cancel", "confirm"]} />
                <Keys s={s} cls="kp-pads-trig" list={["rt", "rb"]} />
              </span>
              <span className="kp-pads-act"><span><KeyCap s={s} b="confirm" />{t("Valider")}</span><span><KeyCap s={s} b="cancel" />{t("Retour")}</span></span>
            </Press>
          ))}
        </Focusable>
      </Focusable>
    </ModalRoot>
  );
};

export function openPadsWindow() {
  openModal("fenêtre choix de la manette", (close) => <PadsModal onClose={close} />);
}

// Mesures de la maquette : grande version, puis version compacte (écran du Deck).
const PADS_CSS = `
.kp-pads-modal:has(.kp-pads){padding:0!important}
.kp-pads-modal .DialogContent{background:transparent!important;box-shadow:none!important;padding:0!important;width:auto!important;max-width:none!important;min-width:0!important;border:0!important}
.kp-pads-modal .DialogContent_InnerWidth{width:auto!important;max-width:none!important}
.kp-pads{--pd-card:#FFFFFF;--pd-side:#F6F4FB;--pd-line:#E4DDF5;--pd-bd:#FFFFFF;--pd-ink:#2A1F3D;--pd-muted:#62587C;
  --w:256px;--art:176px;--d:44px;--o:36px;--tw:44px;--th:38px;--act:24px;
  box-sizing:border-box;width:max-content;padding:32px;border:4px solid var(--pd-bd);border-radius:34px;background:var(--pd-card);color:var(--pd-ink);box-shadow:0 26px 80px rgba(0,0,0,.6);display:flex;flex-direction:column;gap:36px;font-family:"Kumo Nunito",sans-serif}
html[data-kumo-theme=dark] .kp-pads{--pd-card:#231D3D;--pd-side:#1C1733;--pd-line:#2E2650;--pd-bd:#2D2650;--pd-ink:#EEEAFB;--pd-muted:#A9A1C6}
.kp-pads b{font-family:"Kumo Fredoka",sans-serif}
.kp-pads svg{display:block}
.kp-pads-head{display:flex;align-items:center;gap:13px;white-space:nowrap}
.kp-pads-ic{width:42px;height:42px;border-radius:50%;background:linear-gradient(135deg,#4F7BFF,#8A5CFF);color:#fff;display:flex;align-items:center;justify-content:center;flex:none}
.kp-pads-ic svg{width:60%;height:60%}
.kp-pads-head b{font-weight:600;font-size:27px;line-height:34px}
.kp-pads-head>span:last-child{margin-left:auto;padding-left:20px;font-weight:700;font-size:16px;color:var(--pd-muted)}
.kp-pads-row{display:flex;gap:18px}
.kp-pads-card{position:relative;box-sizing:border-box;width:var(--w);border:3px solid var(--pd-line);border-radius:26px;background:var(--pd-side);overflow:hidden;display:flex;flex-direction:column;align-items:center;cursor:pointer;transition:transform .16s ease-out,box-shadow .16s ease-out}
.kp-pads-steam{--tint:rgba(138,92,255,.24);--name:#6A3FE0}.kp-pads-xbox{--tint:rgba(47,174,102,.2);--name:#1B7A44}
.kp-pads-playstation{--tint:rgba(62,139,240,.22);--name:#2160C4}.kp-pads-nintendo{--tint:rgba(229,72,77,.18);--name:#C2313B}
html[data-kumo-theme=dark] .kp-pads-steam{--name:#B9A6FF}html[data-kumo-theme=dark] .kp-pads-xbox{--name:#5BD18B}
html[data-kumo-theme=dark] .kp-pads-playstation{--name:#7DB4FF}html[data-kumo-theme=dark] .kp-pads-nintendo{--name:#FF8A8F}
.kp-pads-card.kp-pads-on{border-color:#2FAE66}
.kp-pads-card.gpfocus{border-color:#7B5CFF;box-shadow:0 0 0 4px rgba(123,92,255,.45),0 18px 40px rgba(60,30,160,.45);transform:translateY(-6px)}
.kp-pads-card.gpfocus>b{color:var(--name)}
.kp-pads-art{width:100%;height:var(--art);box-sizing:border-box;padding:18px 22px 0;background:var(--tint);display:flex;align-items:center;justify-content:center}
.kp-pads-art>span{display:block;width:100%;margin-top:-10px}
.kp-pads-art svg{width:100%;height:auto;overflow:visible}
.kp-pads-ok{position:absolute;right:12px;top:12px;width:30px;height:30px;border-radius:50%;background:#2FAE66;color:#fff;display:flex;align-items:center;justify-content:center}
.kp-pads-ok svg{width:63%;height:63%}
.kp-pads-card>b{font-weight:700;font-size:24px;line-height:30px;margin:14px 0}
.kp-pads-keys{width:100%;box-sizing:border-box;padding:0 12px;display:flex;align-items:center;justify-content:space-between}
.kp-pads-trig{display:flex;flex-direction:column;align-items:center;gap:9px}
.kp-pads-dia{position:relative;width:calc(2*var(--o) + var(--d));height:calc(2*var(--o) + var(--d));flex:none}
.kp-pads-dia .kg{position:absolute;left:var(--o);top:var(--o)}
.kp-pads-dia .kg-top{top:0}.kp-pads-dia .kg-confirm{top:calc(2*var(--o))}.kp-pads-dia .kg-left{left:0}.kp-pads-dia .kg-cancel{left:calc(2*var(--o))}
.kp-pads .kg{box-sizing:border-box;display:flex;align-items:center;justify-content:center;flex:none;font-family:"Kumo Fredoka",sans-serif;line-height:1}
.kp-pads .kg.kg-face{width:var(--d);height:var(--d);font-size:calc(var(--d)*.54)}
html[data-kumo-theme=dark] .kp-pads .kg{box-shadow:0 0 0 1.5px #3A3160}
.kp-pads .kg svg{width:69%;height:69%;stroke-width:2.2}
.kp-pads .kg.kg-bump{min-width:0;width:var(--tw);height:calc(var(--th)*.8);padding:0;font-size:calc(var(--th)*.47);letter-spacing:0;border-radius:15px 15px 6px 6px/12px 12px 6px 6px!important}
.kp-pads .kg.kg-bump.kg-lt,.kp-pads .kg.kg-bump.kg-rt{height:var(--th);padding-top:3px;border-radius:50% 50% 5px 5px/52% 52% 5px 5px!important}
.kp-pads-act{width:100%;box-sizing:border-box;margin-top:18px;padding:12px 0;border-top:1.5px solid var(--pd-line);display:flex;justify-content:center;gap:20px;font-family:"Kumo Fredoka",sans-serif;font-weight:600;font-size:15.5px;color:var(--pd-muted)}
.kp-pads-act>span{display:flex;align-items:center;gap:7px}
.kp-pads-act .kg.kg-face{--d:var(--act)}
@media (max-width:1190px),(max-height:640px){
.kp-pads{--w:184px;--art:118px;--d:30px;--o:25px;--tw:30px;--th:27px;--act:18px;padding:22px;border-radius:24px;gap:27px}
.kp-pads-head{gap:9px}.kp-pads-ic{width:30px;height:30px}.kp-pads-head b{font-size:19px;line-height:24px}.kp-pads-head>span:last-child{font-size:12px}
.kp-pads-row{gap:11px}.kp-pads-card{border-radius:18px}.kp-pads-art{padding:13px 16px 0}.kp-pads-art>span{margin-top:-8px}
.kp-pads-ok{right:8px;top:8px;width:22px;height:22px}.kp-pads-card>b{font-size:17px;line-height:22px;margin:8px 0 7px}
.kp-pads-keys{padding:0 9px}.kp-pads-trig{gap:6px}
.kp-pads-act{margin-top:9px;padding:8px 0;gap:10px;font-size:12px}.kp-pads-act>span{gap:5px}
}
@media (prefers-reduced-motion:reduce){.kp-pads-card{transition:none}}`;
