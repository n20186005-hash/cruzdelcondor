"use client";

import { useEffect, useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";
import Link from "next/link";
import { analyticsCopy, analyticsLinks } from "./analytics-copy";
import type { Locale } from "@/i18n/translations";

const ID = "G-HXM22WWPKP";
const KEY = "cruzdelcondor-analytics-v1";
const EVENT = "cruzdelcondor-analytics-choice";
const DISABLE = "ga-disable-G-HXM22WWPKP";
let inDocument: "allow" | "deny" | null = null;
let loader: HTMLScriptElement | undefined;

type GaWindow = Window & { dataLayer?: unknown[]; gtag?: (...args: unknown[]) => void; [DISABLE]?: boolean };
function read() {
  if (inDocument) return inDocument;
  try {
    const value = localStorage.getItem(KEY);
    return value === "allow" || value === "deny" ? value : null;
  } catch { return null; }
}
function ssr() { return null; }
function subscribe(notify: () => void) {
  const stored = (event: StorageEvent) => {
    if (event.key !== KEY && event.key !== null) return;
    inDocument = null;
    if (read() !== "allow") halt();
    notify();
  };
  addEventListener(EVENT, notify);
  addEventListener("storage", stored);
  return () => { removeEventListener(EVENT, notify); removeEventListener("storage", stored); };
}
function halt() {
  (window as GaWindow)[DISABLE] = true;
  if (!loader) return;
  loader.remove();
  // Start a clean document so an already-running tag cannot survive withdrawal.
  location.reload();
}
function choose(allow: boolean) {
  inDocument = allow ? "allow" : "deny";
  try { localStorage.setItem(KEY, inDocument); } catch { /* fail closed on the next page */ }
  if (!allow) {
    (window as GaWindow)[DISABLE] = true;
    const targetCookie = "_ga_" + ID.slice(2);
    for (const name of ["_ga", targetCookie]) {
      const expire = `${name}=; Max-Age=0; Path=/; SameSite=Lax`;
      document.cookie = expire;
      for (const domain of [location.hostname, "cruzdelcondor.com"]) {
        document.cookie = `${expire}; Domain=${domain}`;
      }
    }
    halt();
  }
  dispatchEvent(new Event(EVENT));
}
function sendPage(path: string) {
  if (read() !== "allow" || loader) return;
  const ga = window as GaWindow;
  ga[DISABLE] = false;
  if (!loader) {
    ga.dataLayer ??= [];
    ga.gtag = function () { ga.dataLayer?.push(arguments); };
    ga.gtag("js", new Date());
    ga.gtag("config", ID, {
      page_location: location.origin + path,
      allow_google_signals: false,
      allow_ad_personalization_signals: false,
    });
    loader = document.createElement("script");
    loader.async = true;
    loader.referrerPolicy = "no-referrer";
    loader.src = "https://www.googletagmanager.com/gtag/js?id=" + ID;
    document.head.append(loader);
  }
}

function queryLang() {
  const value = new URLSearchParams(location.search).get("lang");
  return value === "es" || value === "zh" || value === "qu" ? value : "en";
}
function serverLang(): Locale { return "en"; }
function subscribeLanguage(notify: () => void) {
  addEventListener("popstate", notify);
  return () => removeEventListener("popstate", notify);
}
export function AnalyticsDisclosure() {
  const lang = useSyncExternalStore(subscribeLanguage, queryLang, serverLang);
  return <section lang={lang} className="my-6 space-y-3">
    <h2 className="text-lg font-semibold">{analyticsCopy[lang].title}</h2>
    <p>{analyticsCopy[lang].disclosure}</p>
    <Link className="underline" href={"/cookies?lang="+lang}>{analyticsLinks[lang].cookies}</Link>
  </section>;
}
export default function AnalyticsChoice({ preferences = false, locale }: { preferences?: boolean; locale?: Locale }) {
  const pathname = usePathname();
  const choice = useSyncExternalStore(subscribe, read, ssr);
  const prefix = pathname?.split("/")[1];
  const storedLocale = useSyncExternalStore(subscribeLanguage, queryLang, serverLang);
  const lang = locale ?? (prefix === "es" || prefix === "zh" || prefix === "qu" || prefix === "en" ? prefix : storedLocale);
  const text = analyticsCopy[lang];
  const suffix = "?lang="+lang;
  useEffect(() => {
    if (!preferences && choice === "allow" && pathname) sendPage(pathname);
  }, [choice, pathname, preferences]);
  if (!preferences && (choice || pathname?.replace(/\/$/, "") === "/cookies")) return null;
  return (
    <aside aria-label={text.title} lang={lang} className={!preferences ? "fixed bottom-2 right-2 z-50 max-w-sm rounded-lg border border-slate-300 bg-white p-4 text-slate-900 shadow-lg" : "space-y-3"}>
      <h2 className="font-semibold">{text.title}</h2>
      <p className="mt-1">{text.ask}</p>
      {preferences && <p aria-live="polite">{choice === "allow" ? text.on : text.off}</p>}
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" className="rounded border border-slate-500 px-3 py-2" onClick={() => choose(true)} disabled={choice === "allow"}>{text.allow}</button>
        <button type="button" className="rounded border border-slate-500 px-3 py-2" onClick={() => choose(false)} disabled={choice === "deny"}>{choice === "allow" ? text.withdraw : text.deny}</button>
      </div>
      <div className="mt-2 flex flex-wrap gap-3">
        <Link className="underline" href={"/privacy" + suffix}>{analyticsLinks[lang].privacy}</Link>
        {!preferences && <Link className="underline" href={"/cookies" + suffix}>{analyticsLinks[lang].cookies}</Link>}
      </div>
    </aside>
  );
}
