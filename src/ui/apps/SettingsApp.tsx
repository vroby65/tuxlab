import { useEffect, useState } from "react";
import { machine } from "../../vm/machine";
import { HOME } from "../../vm/guestfs";
import * as idb from "../../vm/idb";
import { IMAGE_URL, PUBLIC_RELAY } from "../../vm/config";
import { SKINS, prefsStore, usePrefs } from "../prefs";
import { SkinLogo } from "../icons";
import { downloadBlob, formatSize, importZip, pickFiles, zipFolder } from "../actions";
import { useMachineStatus } from "../hooks";

export function SettingsApp() {
    const prefs = usePrefs();
    const status = useMachineStatus();
    const [mem, setMem] = useState(machine.settings.memoryMB);
    const [relay, setRelay] = useState(machine.settings.networkRelay);
    const [usage, setUsage] = useState<string>("");
    const [offline, setOffline] = useState<string>("");
    const [busy, setBusy] = useState(false);

    useEffect(() => {
        idb.storageEstimate().then(e => e && setUsage(`${formatSize(e.usage)} / ${formatSize(e.quota)}`));
    }, [status.phase]);

    const vmChanged = mem !== machine.settings.memoryMB || relay !== machine.settings.networkRelay;

    async function applyVm() {
        if(relay && !/^(wss?|wisps?):\/\/|^fetch(:\/\/.*)?$/.test(relay)) {
            alert("L’URL di rete deve iniziare con wss://, ws://, wisp://, wisps:// oppure essere \"fetch\"");
            return;
        }
        if(!confirm("Per applicare le modifiche devi riavviare la VM. I tuoi file saranno conservati. Continuare?")) return;
        await machine.saveNow();
        await machine.saveSettings({ memoryMB: mem, networkRelay: relay.trim() });
        location.reload();
    }

    async function exportHome() {
        setBusy(true);
        try { downloadBlob(await zipFolder(HOME + "/LTHT"), "LTHT.zip"); }
        catch(e: any) { alert(e.message); }
        finally { setBusy(false); }
    }

    async function importHome() {
        const items = await pickFiles({ accept: ".zip,application/zip" });
        if(!items.length) return;
        const overwrite = confirm(`Estrai "${items[0].file.name}" nella cartella personale (${HOME}).\n\nOK = sovrascrivi i file omonimi, Annulla = conserva i file esistenti`);
        setBusy(true);
        try { alert(`File importati: ${await importZip(items[0].file, HOME, overwrite)}`); }
        catch(e: any) { alert(e.message); }
        finally { setBusy(false); }
    }

    async function reset() {
        if(!confirm("IL RIPRISTINO cancellerà tutti i file creati o modificati nella macchina virtuale e ripartirà dall’immagine originale.\n\nTi consiglio di esportare uno ZIP prima. Continuare?")) return;
        if(prompt('Digita "RIPRISTINA" per confermare il ripristino:') !== "RIPRISTINA") return;
        await machine.factoryReset();
    }

    async function cacheAll() {
        if(!machine.manifest) return;
        if(!confirm(`Scaricare l’intera immagine Debian (~${formatSize(machine.manifest.compressed)}) nella cache per usarla completamente offline?`)) return;
        setOffline("Lettura dell’elenco dei file…");
        try {
            const fsj = await (await fetch(IMAGE_URL + "fs.json?v=" + machine.manifest.version)).json();
            for(const f of ["bzImage", "initrd.img"]) await fetch(IMAGE_URL + f + "?v=" + machine.manifest.version);
            const names = new Set<string>();
            const walk = (list: any[]) => {
                for(const e of list) {
                    if(Array.isArray(e[6])) walk(e[6]);
                    else if((e[3] & 0o170000) === 0o100000) names.add(e[6]);
                }
            };
            walk(fsj.fsroot);
            const all = [...names];
            let done = 0;
            const cache = await caches.open("ltht-image-base");
            const worker = async () => {
                while(all.length) {
                    const n = all.pop()!;
                    const url = new URL(IMAGE_URL + "base/" + n, location.href).href;
                    if(!await cache.match(url)) {
                        const r = await fetch(url);
                        if(r.ok) await cache.put(url, r);
                    }
                    if(++done % 50 === 0) setOffline(`Scaricati ${done}/${names.size} file...`);
                }
            };
            await Promise.all(Array.from({ length: 8 }, worker));
            setOffline(`Completato: ${names.size} file pronti per l’uso offline.`);
        } catch(e: any) {
            setOffline("Errore: " + e.message);
        }
    }

    return (
        <div className="app-settings scroll">
            <section>
                <h3>Aspetto (tema)</h3>
                <p className="muted">Il tema cambia solo i colori e le icone. Il sistema resta Debian 12 (bookworm) i386.</p>
                <div className="skins">
                    {SKINS.map(s => (
                        <button key={s.id} className={"skin-card skin-" + s.id + (prefs.skin === s.id ? " active" : "")}
                                onClick={() => prefsStore.set({ skin: s.id })}>
                            <SkinLogo skin={s.id} size={28} />
                            <b>{s.name}</b>
                            <span className="muted">{s.note}</span>
                        </button>
                    ))}
                </div>
                <label className="field">Dimensione del testo nel terminale
                    <input type="range" min={10} max={28} value={prefs.termFontSize}
                           onChange={e => prefsStore.set({ termFontSize: +e.target.value })} />
                    <span>{prefs.termFontSize}px</span>
                </label>
                <label className="field">Dimensione del testo nell’editor
                    <input type="range" min={10} max={28} value={prefs.editorFontSize}
                           onChange={e => prefsStore.set({ editorFontSize: +e.target.value })} />
                    <span>{prefs.editorFontSize}px</span>
                </label>
            </section>

            <section>
                <h3>Progetti e dati</h3>
                <p className="muted">Le modifiche al disco della VM vengono salvate automaticamente nel browser (IndexedDB) ogni pochi secondi.
                    Spazio utilizzato: {usage || "?"}{machine.persist ? `, ${machine.persist.changedCount} elementi diversi dall’immagine originale` : ""}.</p>
                <div className="row-buttons">
                    <button onClick={exportHome} disabled={busy || status.phase !== "ready"}>Esporta cartella dei progetti ~/LTHT (.zip)</button>
                    <button onClick={importHome} disabled={busy || status.phase !== "ready"}>Importa ZIP in ~/</button>
                </div>
                <div className="row-buttons">
                    <button onClick={cacheAll} disabled={status.phase !== "ready"}>Scarica l’intera immagine per usarla offline</button>
                    {offline && <span className="muted">{offline}</span>}
                </div>
            </section>

            <section>
                <h3>Macchina virtuale</h3>
                <label className="field">Memoria RAM
                    <select value={mem} onChange={e => setMem(+e.target.value)}>
                        {[256, 384, 512, 768, 1024].map(m => <option key={m} value={m}>{m} MB</option>)}
                    </select>
                </label>
                <label className="field col">Rete della macchina virtuale (relay v86)
                    <input type="text" placeholder="lascia vuoto per disattivare la rete; es. wss://relay.widgetry.org/ o ws://localhost:8080/" value={relay}
                           onChange={e => setRelay(e.target.value)} />
                </label>
                <div className="row-buttons">
                    <button onClick={() => setRelay(PUBLIC_RELAY)} disabled={relay === PUBLIC_RELAY}>Relay pubblico (predefinito)</button>
                    <button onClick={() => setRelay("")} disabled={!relay}>Disattiva la rete</button>
                </div>
                <p className="muted small">La macchina virtuale usa per impostazione predefinita il relay pubblico di v86 ({PUBLIC_RELAY}):
                    gratuito e condiviso, quindi può essere lento o sovraccarico. Se attivo, <b>tutto il traffico di rete della VM passa dal relay</b>{" "}
                    (i tuoi file non vengono inviati a meno che non li carichi tu). La VM ottiene un IP all’avvio; se perdi la connessione, esegui
                    <code>sudo ltht-net</code>. Per verificare: <code>curl -I https://deb.debian.org</code>. Puoi usare anche un relay privato
                    (wsproxy/wisp) e inserire l’URL qui sopra. Senza rete, <code>apt</code> segnalerà un errore.</p>
                <div className="row-buttons">
                    <button className="primary" disabled={!vmChanged} onClick={applyVm}>Applica e riavvia</button>
                    <button onClick={async () => { await machine.saveNow(); await machine.dropSnapshots(); location.reload(); }}>
                        Riavvia da zero (conserva i file)
                    </button>
                </div>
            </section>

            <section className="danger-zone">
                <h3>Ripristina macchina</h3>
                <p className="muted">Cancella le modifiche e l’istantanea e riparte dall’immagine Debian originale, con gli esempi in ~/LTHT.</p>
                <button className="danger" onClick={reset}>Ripristina macchina...</button>
            </section>
        </div>
    );
}
