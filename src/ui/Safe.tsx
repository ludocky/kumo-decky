// Filet de sécurité : si une page Kumo plante (une mise à jour de Steam a changé quelque chose),
// on affiche la page d'origine de Steam au lieu d'un écran d'erreur. Le plantage est noté dans la console.
import { Component, ComponentType, createElement, ReactNode, useEffect } from "react";
import { navigate } from "../steam";

interface Props { children?: ReactNode; fallback?: ReactNode; where: string }
interface State { failed: boolean; path: string }

const path = () => { try { return window.location.pathname; } catch { return ""; } };

class SafeBoundary extends Component<Props, State> {
  state: State = { failed: false, path: path() };
  static getDerivedStateFromError() { return { failed: true }; }
  // Changement de page : on retente Kumo (l'erreur ne touchait peut-être que ce jeu-là).
  static getDerivedStateFromProps(_: Props, s: State) {
    const p = path();
    return p !== s.path ? { failed: false, path: p } : null;
  }
  componentDidCatch(e: unknown) { console.error(`[Kumo] ${this.props.where} : page d'origine de Steam affichée`, e); }
  render() { return this.state.failed ? (this.props.fallback ?? null) : this.props.children; }
}

// Les composants « classe » ne peuvent pas être appelés comme une fonction, or d'autres plugins
// appellent directement ce que Kumo place dans les pages de Steam : Unifideck (comme TabMaster)
// descend ainsi DEUX niveaux sous la route /library. Deux fonctions précèdent donc le vrai filet.
const SafeLayer = (p: Props) => createElement(SafeBoundary, p);
export const Safe = (p: Props) => createElement(SafeLayer, p);

// Route propre à Kumo (pas de page Steam derrière) : en cas d'erreur, retour à la bibliothèque.
const BackToLibrary = () => { useEffect(() => { navigate("/library"); }, []); return null; };
export const safeRoute = (Page: ComponentType, where: string): ComponentType =>
  () => createElement(Safe, { where, fallback: createElement(BackToLibrary) }, createElement(Page));
