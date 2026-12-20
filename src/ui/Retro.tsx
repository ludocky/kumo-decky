// Compte RetroAchievements : pseudo et clé Web API de l'utilisateur, vérifiés auprès du site
// puis gardés sur le Deck. Ils servent à afficher la progression des jeux d'émulation sur leur fiche.
import { callable } from "@decky/api";
import { Focusable, TextField } from "@decky/ui";
import { FC, useEffect, useState } from "react";
import { t } from "../i18n";
import * as S from "../steam";
import { Page, Press, TopBar } from "./Pages";

export const ROUTE_RA = "/kumo/retroachievements";

const raStatus = callable<[], { user: string; ok: boolean }>("ra_status");
const raSet = callable<[user: string, key: string], string>("ra_set");

export const RetroAccountPage: FC = () => {
  const [st, setSt] = useState<{ user: string; ok: boolean } | null>(null);
  const [user, setUser] = useState("");
  const [key, setKey] = useState("");
  const [msg, setMsg] = useState("");
  useEffect(() => { raStatus().then((r) => { setSt(r); setUser(r?.user ?? ""); }).catch(() => setSt({ user: "", ok: false })); }, []);
  const save = async () => {
    if (!key.trim()) { setMsg(user.trim() ? t("Saisis aussi ta clé Web API.") : ""); return; }
    setMsg(t("Vérification…"));
    const err = await raSet(user.trim(), key.trim());
    if (err) { setMsg(t(err)); return; }
    setKey("");
    setMsg(user.trim() ? t("C'est fait : ton compte est relié.") : t("Compte retiré."));
    raStatus().then(setSt).catch(() => undefined);
  };
  return (
    <Page underHeader className="kp-ra-page">
      <TopBar />
      <h1 className="kp-pill" style={{ alignSelf: "flex-start", background: "linear-gradient(90deg,#E8A400,#FF9A4D)", color: "#2A1F3D" }}>RetroAchievements</h1>
      <div className="kp-card kp-art-key">
        <p className="kp-muted">{t("Kumo montre ta progression RetroAchievements sur la fiche de tes jeux d'émulation. Il faut un compte gratuit sur retroachievements.org : ton pseudo, et ta clé Web API (sur le site : Paramètres → Authentification → Clé Web API). Ils restent sur ton Deck.")}</p>
        {st?.ok && <p><b>{t("Compte relié : {u}", { u: st.user })}</b></p>}
        <Focusable className="kp-art-keyrow" flow-children="row" noFocusRing>
          <div className="kp-art-field"><TextField value={user} onChange={(e) => setUser(e.target.value)} placeholder={t("Pseudo RetroAchievements")} /></div>
          <div className="kp-art-field"><TextField value={key} onChange={(e) => setKey(e.target.value)} bIsPassword placeholder={st?.ok ? t("Nouvelle clé (facultatif)") : t("Clé Web API")} /></div>
          <Press className="kp-tab kp-big kp-green" onPress={save}>{t("Enregistrer")}</Press>
        </Focusable>
        {msg && <span className="kp-muted">{msg}</span>}
        <Focusable className="kp-art-keyrow" flow-children="row" noFocusRing>
          <Press className="kp-tab" onPress={() => S.openExternal("https://retroachievements.org/settings")}>{t("Ouvrir le site pour trouver la clé")}</Press>
          {st?.ok && <Press className="kp-tab kp-soft" onPress={async () => { await raSet("", ""); setUser(""); setMsg(t("Compte retiré.")); raStatus().then(setSt).catch(() => undefined); }}>{t("Retirer le compte")}</Press>}
        </Focusable>
      </div>
    </Page>
  );
};
